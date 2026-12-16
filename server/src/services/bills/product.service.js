import { productModel } from "../../models/index.js";

export const addProduct = async (company, data) => {
  const result = await productModel.create({ ...fields(data), company });
  return result;
};
export const getProducts = async (company) =>
  await productModel.find({ company }).sort({ name: 1 });
export const updateProduct = async (company, id, data) =>
  await productModel.findOneAndUpdate(
    { company, _id: id },
    { $set: fields(data) },
    { new: true },
  );
export const updateProductStatus = async (company, id, data) =>
  await productModel.findOneAndUpdate(
    { company, _id: id },
    { status: data.status },
    { new: true },
  );
export const deleteProduct = async (company, id) =>
  await productModel.findOneAndDelete({ company, _id: id });

function fields({ name, price, unit, measure, status }) {
  return { name, price, unit, measure, status };
}
