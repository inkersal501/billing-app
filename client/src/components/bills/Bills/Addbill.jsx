import { useEffect, useState, useRef } from "react";
import Modal from "react-modal";
import { useSelector } from "react-redux";
import { fetchProducts } from "@billsjs/product";
import { addBill } from "@billsjs/bill";
import { searchCustomersbyPhone } from "@billsjs/customer";
import { money } from "./report";

export default function AddBill({ close, saved, view, receiptOpen }) {
  const [last, setLast] = useState(null);
  const [details, expand] = useState(false);
  const finder = useRef(null);
  const form = useRef(null);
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
    function shortcut(e) {
      if (
        !receiptOpen &&
        e.key === "Enter" &&
        (e.ctrlKey || e.metaKey) &&
        !e.isComposing
      ) {
        e.preventDefault();
        if (!busy && !e.repeat) form.current?.requestSubmit();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [busy, receiptOpen]);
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
    if (result?.data?._id) {
      setLast(result.data);
      setCart([]);
      setPhone("");
      setName("");
      suggest([]);
      expand(false);
      search("");
      saving(false);
      saved();
      requestAnimationFrame(() => focusSearch());
      return;
    }
    saving(false);
    warn(
      result?.error?.response?.data?.error ||
        "Could not confirm the save. Check bill history before retrying.",
    );
  }

  const matches = (catalog || []).filter((p) =>
    p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function focusSearch() {
    if (window.matchMedia("(pointer:fine)").matches) finder.current?.focus();
  }
  function bump(product, step) {
    const qty = Number(cart.find((i) => i._id === product._id)?.quantity || 0);
    const next = Number((qty + step).toFixed(3));
    change(product, next > 0 ? next : null);
    if (query) {
      search("");
      focusSearch();
    }
  }
  function dismiss() {
    if (
      !busy &&
      !receiptOpen &&
      (!cart.length || window.confirm("Discard this unsaved bill?"))
    )
      close();
  }
  return (
    <Modal
      isOpen
      contentLabel="Quick bill"
      overlayClassName="veil"
      className="desk quick"
      onAfterOpen={focusSearch}
      onRequestClose={dismiss}
      shouldCloseOnOverlayClick={false}
    >
      <form
        ref={form}
        onSubmit={submit}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          if (e.target.tagName === "INPUT") {
            e.preventDefault();
            if (e.target === finder.current && query.trim() && matches.length)
              bump(matches[0], 1);
          }
        }}
      >
        <fieldset disabled={busy}>
          <header>
            <h2>Quick bill</h2>
            {last && (
              <button type="button" onClick={() => view(last)} role="button">
                ✓ #{last.billNumber} saved · Receipt
              </button>
            )}
            <button type="button" aria-label="Close billing" onClick={dismiss}>
              ✕
            </button>
          </header>
          <div className="counter">
            <section className="menu">
              <input
                ref={finder}
                type="search"
                aria-label="Search products"
                placeholder="Search products"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <div className="tiles">
                {matches.map((p) => {
                  const selected = cart.find((i) => i._id === p._id);
                  return (
                    <button
                      type="button"
                      aria-label={"Add " + p.name}
                      key={p._id}
                      className={selected ? "picked" : ""}
                      onClick={() => bump(p, 1)}
                    >
                      <span>{p.name}</span>
                      <small>
                        {money(p.price)} {p.unit}
                        {p.measure}
                      </small>
                      <b>{selected ? "×" + selected.quantity : "+"}</b>
                    </button>
                  );
                })}
                {!matches.length && (
                  <p>
                    {catalog === null
                      ? "Loading products…"
                      : catalog === false
                        ? "Could not load products. Reopen to retry."
                        : query
                          ? "No matches"
                          : "No available products"}
                  </p>
                )}
              </div>
            </section>
            <section className="ticket">
              <div className="basket">
                <button
                  type="button"
                  aria-expanded={details}
                  onClick={() => expand(!details)}
                >
                  {details
                    ? "Hide details"
                    : name || phone || "+ Customer (optional)"}
                </button>
                {details && (
                  <div>
                    {" "}
                    <div className="filters">
                      <input
                        aria-label="Phone"
                        inputMode="numeric"
                        placeholder="Phone"
                        value={phone}
                        onChange={(e) =>
                          setPhone(
                            e.target.value.replace(/\D/g, "").slice(0, 15),
                          )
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
                  </div>
                )}
                {!cart.length && (
                  <p role="status">
                    {last
                      ? "Ready for the next customer."
                      : "Tap an item to start. Tap again to add one more."}
                  </p>
                )}
                {cart.map((i) => (
                  <div className="orderRow" key={i._id}>
                    <div>
                      <strong>{i.name}</strong>
                      <small>{money(amount(i) / 100)}</small>
                    </div>
                    <button
                      type="button"
                      aria-label={"Decrease " + i.name}
                      onClick={() => bump(i, -1)}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      aria-label={"Quantity for " + i.name}
                      value={i.quantity}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => change(i, e.target.value)}
                      required
                      min=".001"
                      step=".001"
                    />
                    <button
                      type="button"
                      aria-label={"Increase " + i.name}
                      onClick={() => bump(i, 1)}
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
              {error && <p role="alert">{error}</p>}
              <button
                className="primary pay"
                type="submit"
                disabled={!cart.length}
                title="Ctrl + Enter"
              >
                <span>{busy ? "Saving…" : "Save bill"}</span>
                <span>{money(total)}</span>
              </button>
            </section>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
