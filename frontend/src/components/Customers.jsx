import React, { useEffect, useState } from "react";
import { getCustomers, createCustomer, deleteCustomer, getErrorMessage } from "../api";
import Banner from "./Banner";

const EMPTY_FORM = { full_name: "", email: "", phone: "" };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getCustomers();
      setCustomers(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const validate = () => {
    if (!form.full_name.trim()) return "Full name is required.";
    if (!EMAIL_PATTERN.test(form.email)) return "Enter a valid email address.";
    if (!form.phone.trim()) return "Phone number is required.";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      await createCustomer({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      setSuccess("Customer added successfully.");
      setForm(EMPTY_FORM);
      setError("");
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this customer? This cannot be undone.")) return;
    try {
      await deleteCustomer(id);
      setSuccess("Customer deleted.");
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <Banner type="error" message={error} onDismiss={() => setError("")} />
      <Banner type="success" message={success} onDismiss={() => setSuccess("")} />

      <form className="form-card" onSubmit={handleSubmit}>
        <h3 className="section-title">Add Customer</h3>
        <div className="form-grid">
          <label>
            Full Name
            <input
              type="text"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="e.g. Jane Doe"
            />
          </label>
          <label>
            Email Address
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="jane@example.com"
            />
          </label>
          <label>
            Phone Number
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 555 123 4567"
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            Add Customer
          </button>
        </div>
      </form>

      <h3 className="section-title">All Customers</h3>
      {loading ? (
        <p className="muted">Loading customers…</p>
      ) : customers.length === 0 ? (
        <p className="muted">No customers yet. Add your first one above.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>{c.full_name}</td>
                <td>{c.email}</td>
                <td>{c.phone}</td>
                <td className="row-actions">
                  <button className="btn btn--small btn--danger" onClick={() => handleDelete(c.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
