"""
models.py
---------
Each class here = one table in PostgreSQL. SQLAlchemy creates the actual
tables for us at startup (see main.py: Base.metadata.create_all).

Relationships:
  Customer  --(1 to many)-->  Order
  Order     --(1 to many)-->  OrderItem
  Product   --(1 to many)-->  OrderItem

An Order doesn't store products directly. Instead, each OrderItem links
one Order to one Product with a quantity - this is the standard way to
model "an order can contain multiple products."
"""

from sqlalchemy import (
    Column, Integer, String, Float, ForeignKey, DateTime, func
)
from sqlalchemy.orm import relationship
from .database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    sku = Column(String, unique=True, nullable=False, index=True)  # must be unique
    price = Column(Float, nullable=False)
    quantity = Column(Integer, nullable=False, default=0)  # stock on hand

    order_items = relationship("OrderItem", back_populates="product")


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)  # must be unique
    phone = Column(String, nullable=False)

    orders = relationship("Order", back_populates="customer")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    total_amount = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    customer = relationship("Customer", back_populates="orders")
    items = relationship(
        "OrderItem", back_populates="order", cascade="all, delete-orphan"
    )


class OrderItem(Base):
    """
    Line item inside an order, e.g. "3 x Widget A".
    We store unit_price at the time of purchase so historical orders stay
    accurate even if the product's price changes later.
    """
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)

    order = relationship("Order", back_populates="items")
    product = relationship("Product", back_populates="order_items")
