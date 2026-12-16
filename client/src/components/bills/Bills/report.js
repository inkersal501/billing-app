export const money = (value) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR" });
export const title = (item) =>
  item.name || item.product?.name || "Removed product";
export const buyer = (bill) => bill.customer?.name || "Walk-in";
export const day = (date) =>
  new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export function period(days) {
  const now = new Date(),
    end = day(now);
  now.setDate(now.getDate() - days + 1);
  return [day(now), end];
}
export function report(bills, query) {
  const rows = bills.filter((b) =>
    [b.billNumber, buyer(b), b.customer?.phone, ...b.products.map(title)].some(
      (v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    ),
  );
  const daily = new Map(),
    products = new Map();
  let total = 0,
    units = 0;
  for (const b of rows) {
    const key = day(new Date(b.date));
    total += b.totalAmount;
    daily.set(key, (daily.get(key) || 0) + b.totalAmount);
    for (const item of b.products) {
      units += item.quantity;
      products.set(
        title(item),
        (products.get(title(item)) || 0) + item.quantity,
      );
    }
  }
  return {
    rows,
    total,
    units,
    trend: Array.from(daily, ([date, sales]) => ({
      date,
      sales: +sales.toFixed(2),
    })).sort((a, b) => a.date.localeCompare(b.date)),
    top: [...products].sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}
export function csv(rows) {
  const quote = (v) =>
    '"' +
    String(v)
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  return [
    ["Bill", "Date (UTC)", "Customer", "Phone", "Items", "Total (INR)"],
    ...rows.map((b) => [
      b.billNumber,
      new Date(b.date).toISOString(),
      buyer(b),
      b.customer?.phone || "",
      b.products.map((i) => title(i) + " × " + i.quantity).join(", "),
      b.totalAmount.toFixed(2),
    ]),
  ]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
}
