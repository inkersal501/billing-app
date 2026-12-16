import { billsServices } from "../../services/index.js";
const { productService } = billsServices;

export const add = async (req, res) => {
  try {
    const product = await productService.addProduct(req.user.company, req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const getAll = async (req, res) => {
  try {
    const products = await productService.getProducts(req.user.company);
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const updated = await productService.updateProduct(
      req.user.company,
      req.params.id,
      req.body,
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const updateStatus = async (req, res) => {
  try {
    const updated = await productService.updateProductStatus(
      req.user.company,
      req.params.id,
      req.body,
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const remove = async (req, res) => {
  try {
    await productService.deleteProduct(req.user.company, req.params.id);
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
