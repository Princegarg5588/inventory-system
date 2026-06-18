"""
main.py
-------
Entry point for the backend. This is what `uvicorn app.main:app` runs.

What happens at startup:
  1. We create all database tables if they don't exist yet
     (Base.metadata.create_all). In a bigger production system you'd use
     a migration tool like Alembic instead, but create_all is perfectly
     fine - and common - for an assessment/MVP project.
  2. We enable CORS so the React frontend (running on a different
     origin/port) is allowed to call this API from the browser.
  3. We "mount" each router (products, customers, orders, dashboard).
"""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import products, customers, orders, dashboard

# Creates tables: products, customers, orders, order_items
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Inventory & Order Management API",
    description="Manage products, customers, orders and stock levels.",
    version="1.0.0",
)

# Comma-separated list of allowed frontend origins, e.g.:
# "http://localhost:3000,https://my-frontend.vercel.app"
allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products.router)
app.include_router(customers.router)
app.include_router(orders.router)
app.include_router(dashboard.router)


@app.get("/", tags=["Health"])
def health_check():
    """Simple endpoint to confirm the API is alive - useful for hosting
    platforms (Render/Railway) which periodically ping this to check health."""
    return {"status": "ok", "service": "inventory-order-api"}
