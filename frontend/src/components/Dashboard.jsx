import React, { useEffect, useState } from "react";
import { getDashboardSummary, getErrorMessage } from "../api";
import Banner from "./Banner";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getDashboardSummary();
      setSummary(res.data);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <p className="muted">Loading dashboard…</p>;

  return (
    <div>
      <Banner type="error" message={error} onDismiss={() => setError("")} />

      {summary && (
        <>
          <div className="stat-grid">
            <StatCard label="Total Products" value={summary.total_products} />
            <StatCard label="Total Customers" value={summary.total_customers} />
            <StatCard label="Total Orders" value={summary.total_orders} />
            <StatCard
              label="Low Stock Items"
              value={summary.low_stock_products.length}
              tone={summary.low_stock_products.length > 0 ? "warning" : "default"}
            />
          </div>

          <h3 className="section-title">Low Stock Products</h3>
          {summary.low_stock_products.length === 0 ? (
            <p className="muted">All products are well stocked.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>SKU</th>
                  <th>Quantity Left</th>
                </tr>
              </thead>
              <tbody>
                {summary.low_stock_products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.sku}</td>
                    <td className="text-warning">{p.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, tone = "default" }) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__value">{value}</div>
      <div className="stat-card__label">{label}</div>
    </div>
  );
}
