import test from "node:test";
import assert from "node:assert/strict";
import { priceLines } from "../server/src/services/bills/pricing.js";
import { report, csv } from "../client/src/components/bills/Bills/report.js";

const item = { product: "a", price: 1, quantity: 1.5 };
const tea = { _id: "a", price: 10.25, name: "Tea", status: "Available" };
test("checkout stores catalog values and rounds fractional lines to paise", () => {
  assert.deepEqual(priceLines([item], [tea]), {
    products: [{ ...item, name: "Tea", price: 10.25 }],
    totalAmount: 15.38,
  });
});
test("missing and unavailable products cannot be billed", () => {
  for (const products of [[], [{ ...tea, status: "Not Available" }]])
    assert.throws(() => priceLines([item], products), /unavailable/);
});
test("empty carts and invalid quantities are rejected", () => {
  assert.throws(() => priceLines([], []));
  for (const quantity of [-1, 0, NaN, Infinity, "1"])
    assert.throws(() => priceLines([{ ...item, quantity }], [tea]), /quantity/);
});
const bill = {
  billNumber: 4,
  date: "2026-02-02T12:00:00Z",
  products: [{ ...item, name: "Tea", product: null }],
  totalAmount: 15.38,
};
test("filtered reports preserve deleted product labels and walk-in sales", () => {
  const result = report([bill, { ...bill, products: [] }], "tea");
  assert.deepEqual(result.top, [["Tea", 1.5]]);
  assert.equal(result.total, 15.38);
  assert.equal(report([bill], "walk").rows.length, 1);
});
test("CSV escapes quotes and protects formula-like customer names", () => {
  assert.ok(
    csv([{ ...bill, customer: { name: '=A,"B"' } }]).includes('"\'=A,""B"""'),
  );
});
