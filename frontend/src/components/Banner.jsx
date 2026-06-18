import React from "react";

/**
 * Small reusable banner for showing success or error feedback after an
 * action (e.g. "Product created", "Insufficient stock for Widget A").
 * Kept as its own component so every section (Products/Customers/Orders)
 * shows feedback the same way.
 */
export default function Banner({ type = "error", message, onDismiss }) {
  if (!message) return null;
  return (
    <div className={`banner banner--${type}`} role="alert">
      <span>{message}</span>
      {onDismiss && (
        <button className="banner__dismiss" onClick={onDismiss} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}
