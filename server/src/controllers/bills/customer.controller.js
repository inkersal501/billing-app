import { billsServices } from "../../services/index.js";
const { customerService } = billsServices;

export const add = async (req, res) => {
  try {
    const customer = await customerService.addCustomer(
      req.user.company,
      req.body,
    );
    res.status(201).json(customer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const getAll = async (req, res) => {
  try {
    const customers = await customerService.getCustomers(req.user.company);
    res.json(customers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getByPhone = async (req, res) => {
  try {
    const customers = await customerService.getCustomersByPhone(
      req.user.company,
      req.params.phone,
    );
    res.json(customers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const update = async (req, res) => {
  try {
    const updated = await customerService.updateCustomer(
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
    await customerService.deleteCustomer(req.user.company, req.params.id);
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
