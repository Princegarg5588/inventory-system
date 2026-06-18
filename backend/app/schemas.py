"""
schemas.py
----------
Pydantic models define the SHAPE of data going in and out of the API.

Why this matters:
- "Create" schemas describe what the CLIENT must send us (request body).
- "Out" schemas describe what WE send back (response body).
- FastAPI uses these to auto-validate incoming data (e.g. reject a product
  with a negative price) and to auto-generate the /docs page.

Keeping "Create" and "Out" separate is good practice: e.g. we never want
a client to set a Product's id - the database assigns that.
"""

from pydantic import BaseModel, EmailStr, Field
from typing import List
from datetime import datetime


# ---------- Product ----------

class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    sku: str = Field(..., min_length=1, max_length=50)
    price: float = Field(..., gt=0, description="Must be greater than 0")
    quantity: int = Field(..., ge=0, description="Cannot be negative")


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)
    sku: str | None = Field(None, min_length=1, max_length=50)
    price: float | None = Field(None, gt=0)
    quantity: int | None = Field(None, ge=0)


class ProductOut(ProductBase):
    id: int

    class Config:
        from_attributes = True  # lets Pydantic read SQLAlchemy objects directly


# ---------- Customer ----------

class CustomerBase(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=200)
    email: EmailStr
    phone: str = Field(..., min_length=5, max_length=30)


class CustomerCreate(CustomerBase):
    pass


class CustomerOut(CustomerBase):
    id: int

    class Config:
        from_attributes = True


# ---------- Order ----------

class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., gt=0, description="Must order at least 1 unit")


class OrderCreate(BaseModel):
    customer_id: int
    items: List[OrderItemCreate] = Field(..., min_length=1)


class OrderItemOut(BaseModel):
    product_id: int
    product_name: str
    quantity: int
    unit_price: float

    class Config:
        from_attributes = True


class OrderOut(BaseModel):
    id: int
    customer_id: int
    customer_name: str
    total_amount: float
    created_at: datetime
    items: List[OrderItemOut]

    class Config:
        from_attributes = True


# ---------- Dashboard ----------

class LowStockProduct(BaseModel):
    id: int
    name: str
    sku: str
    quantity: int


class DashboardSummary(BaseModel):
    total_products: int
    total_customers: int
    total_orders: int
    low_stock_products: List[LowStockProduct]
