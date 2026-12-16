import { customerModel } from "../../models/index.js";

export const addCustomer = async (company, data) =>
  customerModel.create({ ...fields(data), company });
export const getCustomers = async (company) =>
  await customerModel.find({ company });
export const getCustomersByPhone = async (company, phone) => {
  if (!/^\d{1,15}$/.test(phone)) return [];
  const customers = await customerModel
    .find({ company, phone: { $regex: phone, $options: "i" } })
    .limit(10);
  return customers;
};
export const updateCustomer = async (company, id, data) =>
  await customerModel.findOneAndUpdate(
    { company, _id: id },
    { $set: fields(data) },
    { new: true },
  );
export const deleteCustomer = async (company, id) =>
  await customerModel.findOneAndDelete({ company, _id: id });

function fields({ name, phone }) {
  return { name, phone };
}
