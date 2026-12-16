import { useEffect, useState } from "react";
import Modal from "react-modal";
import { useSelector } from "react-redux";
import { fetchProducts } from "@billsjs/product";
import { addBill } from "@billsjs/bill";
import { searchCustomersbyPhone } from "@billsjs/customer";
import { money } from "./report";

export default function AddBill({ close, saved }) {
  const { token } = useSelector((s) => s.bills.user);
  const [phone, setPhone] = useState(""),
    [name, setName] = useState(""),
    [customers, suggest] = useState([]);
  const [catalog, load] = useState(null),
    [cart, setCart] = useState([]),
    [query, search] = useState("");
  const [busy, saving] = useState(false),
    [error, warn] = useState("");
  useEffect(() => {
    fetchProducts(token).then((r) =>
      load(r?.data?.filter((p) => p.status === "Available") || false),
    );
  }, [token]);
  useEffect(() => {
    let current = true;
    suggest([]);
    if (phone.length < 4 || name) return;
    const timer = setTimeout(async () => {
      const res = await searchCustomersbyPhone(phone, token);
      if (current) suggest(res?.data || []);
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [phone, token, name]);
  function change(product, quantity) {
    const other = cart.filter((i) => i._id !== product._id);
    if (quantity === null) setCart(other);
    else if (other.length === cart.length)
      setCart([...cart, { ...product, quantity }]);
    else
      setCart(
        cart.map((i) => (i._id === product._id ? { ...i, quantity } : i)),
      );
  }
  const amount = (i) =>
    Math.round(Number(i.price.toFixed(2).replace(".", "")) * i.quantity);
  const total = cart.reduce((sum, i) => sum + amount(i), 0) / 100;
  async function submit(e) {
    e.preventDefault();
    if (busy || !cart.length) return;
    if ((phone || name) && (!name.trim() || phone.length < 7))
      return warn(
        "Enter both a name and phone number, or clear both for a walk-in.",
      );
    saving(true);
    warn("");
    const result = await addBill(
      {
        customer: phone ? { phone, name: name.trim() } : null,
        products: cart.map((i) => ({
          product: i._id,
          quantity: Number(i.quantity),
          price: i.price,
        })),
      },
      token,
    );
    if (result?.data?._id) return saved(result.data);
    saving(false);
    warn(
      result?.error?.response?.data?.error ||
        "Could not confirm the save. Check bill history before retrying.",
    );
  }
  return (
    <Modal
      isOpen
      contentLabel="New bill"
      overlayClassName="veil"
      className="desk slip"
      onRequestClose={() => !busy && close()}
    >
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <h2>New bill</h2>
          <p>Leave customer details blank for a walk-in.</p>
          <div className="filters">
            <input
              aria-label="Phone"
              inputMode="numeric"
              placeholder="Phone"
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, "").slice(0, 15))
              }
            />
            <input
              aria-label="Customer name"
              placeholder="Customer name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          {customers.map((c) => (
            <button
              type="button"
              key={c._id}
              onClick={() => {
                setPhone(c.phone);
                setName(c.name);
              }}
            >
              {c.name} · {c.phone}
            </button>
          ))}
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search products"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="catalog">
            {!catalog
              ? catalog === false
                ? "Unable to load products. Close and reopen to retry."
                : "Loading products…"
              : catalog
                  .filter((p) =>
                    p.name.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((p) => (
                    <button
                      type="button"
                      key={p._id}
                      onClick={() =>
                        change(
                          p,
                          Number(
                            cart.find((i) => i._id === p._id)?.quantity || 0,
                          ) + 1,
                        )
                      }
                    >
                      + {p.name} · {money(p.price)}
                    </button>
                  ))}
            {catalog &&
              !catalog.some((p) =>
                p.name.toLowerCase().includes(query.toLowerCase()),
              ) &&
              "No available products match."}
          </div>
          {cart.map((i) => (
            <div className="line" key={i._id}>
              <span>
                {i.name}
                <small>
                  {money(i.price)} / {i.unit}
                  {i.measure}
                </small>
              </span>
              <input
                aria-label={"Quantity for " + i.name}
                type="number"
                step=".001"
                min=".001"
                required
                value={i.quantity}
                onChange={(e) => change(i, e.target.value)}
              />
              <b>{money(amount(i) / 100)}</b>
              <button
                type="button"
                aria-label={"Remove " + i.name}
                onClick={() => change(i, null)}
              >
                ×
              </button>
            </div>
          ))}
          <h2 className="line">
            Total <span>{money(total)}</span>
          </h2>
          {error && <p role="alert">{error}</p>}
          <footer>
            <button type="button" onClick={close}>
              Cancel
            </button>
            <button className="primary" disabled={!cart.length}>
              {busy ? "Saving…" : "Save bill"}
            </button>
          </footer>
        </fieldset>
      </form>
    </Modal>
  );
}
