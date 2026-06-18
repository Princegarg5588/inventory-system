"""
routers/dashboard.py
---------------------
A single endpoint that powers the frontend Dashboard tab:
totals + a list of products running low on stock.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

LOW_STOCK_THRESHOLD = 10  # tweak this to whatever counts as "low" for your business


@router.get("/summary", response_model=schemas.DashboardSummary)
def get_summary(db: Session = Depends(get_db)):
    total_products = db.query(models.Product).count()
    total_customers = db.query(models.Customer).count()
    total_orders = db.query(models.Order).count()

    low_stock = (
        db.query(models.Product)
        .filter(models.Product.quantity < LOW_STOCK_THRESHOLD)
        .order_by(models.Product.quantity)
        .all()
    )

    return schemas.DashboardSummary(
        total_products=total_products,
        total_customers=total_customers,
        total_orders=total_orders,
        low_stock_products=[
            schemas.LowStockProduct(id=p.id, name=p.name, sku=p.sku, quantity=p.quantity)
            for p in low_stock
        ],
    )
