export function priceLines(items, catalog) {
  if (!Array.isArray(items) || !items.length) throw Error("Add a product");
  const lookup = new Map(catalog.map((p) => [String(p._id), p]));
  let paise = 0;
  const products = items.map(({ product, quantity }) => {
    const entry = lookup.get(product);
    if (!entry || entry.status !== "Available")
      throw Error("Product unavailable");
    if (!Number.isFinite(quantity) || quantity <= 0)
      throw Error("Invalid quantity");
    const { name, price } = entry;
    if (!Number.isFinite(price) || price < 0) throw Error("Invalid price");
    paise += Math.round(Number(price.toFixed(2).replace(".", "")) * quantity);
    if (!Number.isSafeInteger(paise)) throw Error("Invalid amount");
    return { product, name, price: Number(price.toFixed(2)), quantity };
  });
  return { products, totalAmount: paise / 100 };
}
