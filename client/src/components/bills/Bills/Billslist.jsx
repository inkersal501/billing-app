import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Modal from "react-modal";
import { FiPlus, FiDownload, FiPrinter, FiArrowUpRight } from "react-icons/fi";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { fetchBills } from "@billsjs/bill";
import AddBill from "./Addbill";
import { money, title, buyer, period, report, csv } from "./report";

function Charts({ trend, top }) {
  return (
    <section className="plots">
      <article>
        <h2>Daily sales</h2>
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={trend}>
            <CartesianGrid vertical={false} stroke="#edf1f2" />
            <XAxis
              dataKey="date"
              tickFormatter={(v) => v.slice(5)}
              axisLine={false}
              tickLine={false}
              fontSize={12}
            />
            <Tooltip formatter={money} />
            <Bar
              dataKey="sales"
              fill="#07856c"
              maxBarSize={46}
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </article>
      <article>
        <h2>Top products</h2>
        {top.map(([name, count]) => (
          <div className="rank" key={name}>
            <span>{name}</span>
            <b>{+count.toFixed(3)} sold</b>
            <progress value={count} max={top[0][1]} />
          </div>
        ))}
      </article>
    </section>
  );
}
function Receipt({ bill, company, close }) {
  return (
    <Modal
      isOpen
      onRequestClose={close}
      overlayClassName="veil"
      className="desk slip"
      contentLabel="Receipt"
    >
      <h2>{company || "BillingPro"}</h2>
      <p>
        Receipt #{bill.billNumber} · {new Date(bill.date).toLocaleString()}
      </p>
      <p>
        {buyer(bill)} {bill.customer?.phone}
      </p>
      {bill.products.map((item, i) => (
        <div className="line" key={i}>
          <span>
            {title(item)}
            <small>
              {item.quantity} × {money(item.price)}
            </small>
          </span>
          <b>
            {money(
              Math.round(Math.round(item.price * 100) * item.quantity) / 100,
            )}
          </b>
        </div>
      ))}
      <h2 className="line">
        Total <span>{money(bill.totalAmount)}</span>
      </h2>
      <footer>
        <button onClick={close}>Close</button>
        <button className="primary" onClick={() => window.print()}>
          <FiPrinter /> Print / PDF
        </button>
      </footer>
    </Modal>
  );
}
export default function Billslist({ dashboard = false }) {
  const { token, companyname } = useSelector((s) => s.bills.user);
  const [[start, end], setRange] = useState(() => period(dashboard ? 7 : 1));
  const [query, search] = useState(""),
    [bills, setBills] = useState(null),
    [reload, refresh] = useState(0);
  const [adding, add] = useState(false),
    [receipt, view] = useState(null),
    [limit, show] = useState(15);
  const invalid = !start || !end || start > end;
  useEffect(() => {
    let current = true;
    setBills(null);
    show(15);
    if (!invalid) {
      const params = new URLSearchParams({
        startDate: new Date(start + "T00:00:00").toISOString(),
        endDate: new Date(end + "T23:59:59.999").toISOString(),
      });
      fetchBills("?" + params, token).then((res) => {
        if (current) setBills(Array.isArray(res?.data) ? res.data : false);
      });
    }
    return () => {
      current = false;
    };
  }, [start, end, invalid, token, reload]);
  const { rows, total, units, trend, top } = report(bills || [], query);
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\uFEFF", csv(rows)], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "sales-" + start + "-" + end + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <main className="desk">
      <div className="wrap">
        <div className="line">
          <h1>{dashboard ? "Sales overview" : "Bill history"}</h1>
          <button className="primary" onClick={() => add(true)}>
            <FiPlus />
            New bill
          </button>
        </div>
        <div className="filters">
          {[1, 7, 30].map((n) => (
            <button
              key={n}
              aria-pressed={period(n).join() === [start, end].join()}
              onClick={() => setRange(period(n))}
            >
              {n === 1 ? "Today" : n + " days"}
            </button>
          ))}
          <label>
            From{" "}
            <input
              type="date"
              value={start}
              onChange={(e) => setRange([e.target.value, end])}
            />
          </label>
          <label>
            To{" "}
            <input
              type="date"
              value={end}
              onChange={(e) => setRange([start, e.target.value])}
            />
          </label>
        </div>
        {invalid ? (
          <p role="alert">Select a valid start and end date.</p>
        ) : bills === false ? (
          <p role="alert">
            Couldn’t load sales.{" "}
            <button onClick={() => refresh(reload + 1)}>Retry</button>
          </p>
        ) : !bills ? (
          <p role="status">Loading sales…</p>
        ) : (
          <>
            <section className="metrics">
              {[
                ["Total sales", money(total)],
                ["Bills", rows.length],
                ["Average bill", money(total / (rows.length || 1))],
                ["Units sold", +units.toFixed(3)],
              ].map(([label, value]) => (
                <article key={label}>
                  {label}
                  <strong>{value}</strong>
                </article>
              ))}
            </section>
            {dashboard && rows.length > 0 && <Charts trend={trend} top={top} />}
            <article>
              <div className="filters">
                <h2>Transactions</h2>
                <input
                  type="search"
                  aria-label="Search bills"
                  placeholder="Bill #, name, phone or product"
                  value={query}
                  onChange={(e) => {
                    search(e.target.value);
                    show(15);
                  }}
                />
                <button disabled={!rows.length} onClick={download}>
                  <FiDownload />
                  Export CSV
                </button>
              </div>
              {rows.slice(0, limit).map((b) => (
                <button className="entry" key={b._id} onClick={() => view(b)}>
                  <b>#{b.billNumber}</b>
                  <span>
                    {buyer(b)}
                    <small>{new Date(b.date).toLocaleString()}</small>
                  </span>
                  <span>{b.products.map(title).join(", ")}</span>
                  <b>{money(b.totalAmount)}</b>
                  <FiArrowUpRight />
                </button>
              ))}
              {!rows.length && (
                <p>
                  {query
                    ? "No matching bills. Try a different search."
                    : "No bills in this period."}
                </p>
              )}
              {limit < rows.length && (
                <button onClick={() => show(limit + 15)}>
                  Show more ({rows.length - limit})
                </button>
              )}
            </article>
          </>
        )}
        {adding && (
          <AddBill
            close={() => add(false)}
            saved={(bill) => {
              add(false);
              search("");
              setRange(period(1));
              refresh(reload + 1);
              view(bill);
            }}
          />
        )}
        {receipt && (
          <Receipt
            company={companyname}
            bill={receipt}
            close={() => view(null)}
          />
        )}
      </div>
    </main>
  );
}
