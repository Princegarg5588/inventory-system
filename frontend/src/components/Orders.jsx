import React, { useEffect, useState } from "react";
import {
  getOrders,
  createOrder,
  deleteOrder,
  getCustomers,
  getProducts,
  getErrorMessage,
} from "../api";
import Banner from "./Banner";

const EMPTY_LINE = { product_id: "", quantity: "1" };

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState([{ ...EMPTY_LINE }]);
  const [expandedIds, setExpandedIds] = useState(new Set());

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ordersRes, customersRes, productsRes] = await Promise.all([
        getOrders(),
        getCustomers(),
        getProducts(),
      ]);
      setOrders(ordersRes.data);
      setCustomers(customersRes.data);
      setProducts(productsRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const productById = (id) => products.find((p) => p.id === Number(id));

  const updateLine = (index, field, value) => {
    const next = [...lines];
    next[index] = { ...next[index], [field]: value };
    setLines(next);
  };

  const addLine = () => setLines([...lines, { ...EMPTY_LINE }]);
  const removeLine = (index) => setLines(lines.filter((_, i) => i !== index));

  const estimatedTotal = lines.reduce((sum, line) => {
    const product = productById(line.product_id);
    const qty = Number(line.quantity) || 0;
    return product ? sum + product.price * qty : sum;
  }, 0);

  const validate = () => {
    if (!customerId) return "Please select a customer.";
    if (lines.length === 0) return "Add at least one product to the order.";
    for (const line of lines) {
      if (!line.product_id) return "Every line needs a product selected.";
      if (Number(line.quantity) <= 0) return "Quantity must be at least 1.";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = {
      customer_id: Number(customerId),
      items: lines.map((line) => ({
        product_id: Number(line.product_id),
        quantity: Number(line.quantity),
      })),
    };

    try {
      const res = await createOrder(payload);
      setSuccess(`Order #${res.data.id} created — total $${res.data.total_amount.toFixed(2)}.`);
      setCustomerId("");
      setLines([{ ...EMPTY_LINE }]);
      setError("");
      loadAll(); // refresh orders AND products, since stock just changed
    } catch (err) {
      // This is where "insufficient inventory" errors from the backend surface
      setError(getErrorMessage(err));
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this order? Stock will be restored.")) return;
    try {
      await deleteOrder(id);
      setSuccess(`Order #${id} cancelled.`);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleExpand = (id) => {
    const next = new Set(expandedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    setExpandedIds(next);
  };

  return (
    <div>
      <Banner type="error" message={error} onDismiss={() => setError("")} />
      <Banner type="success" message={success} onDismiss={() => setSuccess("")} />

      <form className="form-card" onSubmit={handleSubmit}>
        <h3 className="section-title">Create Order</h3>

        <label className="block-label">
          Customer
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Select a customer…</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name} ({c.email})
              </option>
            ))}
          </select>
        </label>

        <div className="order-lines">
          {lines.map((line, index) => (
            <div className="order-line" key={index}>
              <select
                value={line.product_id}
                onChange={(e) => updateLine(index, "product_id", e.target.value)}
              >
                <option value="">Select a product…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ${p.price.toFixed(2)} ({p.quantity} in stock)
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                className="order-line__qty"
                value={line.quantity}
                onChange={(e) => updateLine(index, "quantity", e.target.value)}
                placeholder="Qty"
              />
              {lines.length > 1 && (
                <button
                  type="button"
                  className="btn btn--small btn--ghost"
                  onClick={() => removeLine(index)}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>

        <button type="button" className="btn btn--small btn--ghost" onClick={addLine}>
          + Add another product
        </button>

        <div className="order-total">Estimated total: ${estimatedTotal.toFixed(2)}</div>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            Create Order
          </button>
        </div>
      </form>

      <h3 className="section-title">All Orders</h3>
      {loading ? (
        <p className="muted">Loading orders…</p>
      ) : orders.length === 0 ? (
        <p className="muted">No orders yet. Create your first one above.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <React.Fragment key={order.id}>
                <tr>
                  <td>#{order.id}</td>
                  <td>{order.customer_name}</td>
                  <td>${order.total_amount.toFixed(2)}</td>
                  <td>{new Date(order.created_at).toLocaleString()}</td>
                  <td className="row-actions">
                    <button className="btn btn--small" onClick={() => toggleExpand(order.id)}>
                      {expandedIds.has(order.id) ? "Hide" : "View"}
                    </button>
                    <button
                      className="btn btn--small btn--danger"
                      onClick={() => handleCancel(order.id)}
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
                {expandedIds.has(order.id) && (
                  <tr className="order-details-row">
                    <td colSpan={5}>
                      <ul className="order-items-list">
                        {order.items.map((item, i) => (
                          <li key={i}>
                            {item.quantity} × {item.product_name} @ ${item.unit_price.toFixed(2)}{" "}
                            = ${(item.quantity * item.unit_price).toFixed(2)}
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
