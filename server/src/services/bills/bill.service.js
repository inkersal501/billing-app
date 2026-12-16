import { billModel, customerModel, productModel } from "../../models/index.js";
import { priceLines } from "./pricing.js";

function populate(query, company) {
  return query.populate([
    { path: "customer", match: { company } },
    { path: "products.product", match: { company } },
  ]);
}

export async function createBill({ company, customer, products }) {
  if (
    !company ||
    !Array.isArray(products) ||
    products.some((item) => typeof item?.product !== "string")
  )
    throw Error("Invalid bill");
  const catalog = await productModel.find({
    company,
    _id: { $in: products.map((item) => item.product) },
  });
  const priced = priceLines(products, catalog);
  let customerId = null;
  if (customer) {
    const name = customer.name?.trim();
    const phone = customer.phone?.trim();
    if (!name || !/^\d{7,15}$/.test(phone))
      throw Error("Enter a name and valid phone number");
    const record = await customerModel.findOneAndUpdate(
      { company, phone },
      { $setOnInsert: { name } },
      { upsert: true, new: true },
    );
    customerId = record._id;
  }
  // Keep existing globally unique numbers. Retry concurrent inserts on index conflict.
  for (let attempt = 0; ; attempt++) {
    const last = await billModel
      .findOne()
      .sort({ billNumber: -1 })
      .select("billNumber");
    try {
      const bill = await billModel.create({
        ...priced,
        company,
        customer: customerId,
        billNumber: (last?.billNumber ?? 0) + 1,
      });
      return populate(bill, company);
    } catch (error) {
      if (!error.keyPattern?.billNumber || error.code !== 11000 || attempt >= 4)
        throw error;
    }
  }
}

export function getBills(company, startDate, endDate) {
  const start = new Date(startDate || Date.now());
  const end = new Date(endDate || Date.now());
  if (!company || !Number.isFinite(+start) || !Number.isFinite(+end))
    throw Error("Invalid date range");
  if (!startDate || startDate.length === 10) start.setHours(0, 0, 0, 0);
  if (!endDate || endDate.length === 10) end.setHours(23, 59, 59, 999);
  if (start > end) throw Error("Invalid date range");
  return populate(
    billModel.find({ company, date: { $gte: start, $lte: end } }),
    company,
  ).sort({ date: -1 });
}
