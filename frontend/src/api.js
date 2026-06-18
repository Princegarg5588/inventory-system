/**
 * api.js
 * ------
 * One place that knows how to talk to the backend. Every component
 * imports from here instead of calling axios directly - so if the API
 * base URL or auth headers ever change, we only edit this one file.
 *
 * REACT_APP_API_URL is baked into the build at build-time (this is how
 * Create React App env vars work - they must start with REACT_APP_).
 * Locally it points to http://localhost:8000 (see frontend/.env.example).
 * In production it points to your deployed backend URL (Render/Railway/Fly.io).
 */

import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// Products
export const getProducts = () => api.get("/products/");
export const getProduct = (id) => api.get(`/products/${id}`);
export const createProduct = (data) => api.post("/products/", data);
export const updateProduct = (id, data) => api.put(`/products/${id}`, data);
export const deleteProduct = (id) => api.delete(`/products/${id}`);

// Customers
export const getCustomers = () => api.get("/customers/");
export const createCustomer = (data) => api.post("/customers/", data);
export const deleteCustomer = (id) => api.delete(`/customers/${id}`);

// Orders
export const getOrders = () => api.get("/orders/");
export const getOrder = (id) => api.get(`/orders/${id}`);
export const createOrder = (data) => api.post("/orders/", data);
export const deleteOrder = (id) => api.delete(`/orders/${id}`);

// Dashboard
export const getDashboardSummary = () => api.get("/dashboard/summary");

/**
 * Pulls a readable message out of an axios error.
 * FastAPI sends errors as { detail: "..." } - we fall back to a generic
 * message if the shape is ever different (e.g. network failure).
 */
export const getErrorMessage = (error) => {
  if (error.response && error.response.data && error.response.data.detail) {
    return error.response.data.detail;
  }
  return "Something went wrong. Please check your connection and try again.";
};

export default api;
