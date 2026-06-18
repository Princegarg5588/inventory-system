"""
routers/orders.py
------------------
All endpoints under /orders. This file contains the most important
business logic in the whole app:

  1. An order references an existing customer and 1+ products.
  2. Before creating the order, we check EVERY requested product has
     enough stock. If even one doesn't, we reject the WHOLE order
     (nothing is partially created).
  3. The backend - not the client - calculates total_amount, using each
     product's current price at the time of order.
  4. Creating the order automatically reduces stock for each product.
  5. All of this happens in a single DB transaction: if anything fails
     partway through, everything is rolled back so stock and orders
     never get out of sync.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/orders", tags=["Orders"])


def _serialize_order(order: models.Order) -> schemas.OrderOut:
    """Helper to convert an Order ORM object (with relationships) into the
    API response shape, since OrderOut needs customer_name and product_name
    which live on related tables, not directly on Order/OrderItem."""
    return schemas.OrderOut(
        id=order.id,
        customer_id=order.customer_id,
        customer_name=order.customer.full_name,
        total_amount=order.total_amount,
        created_at=order.created_at,
        items=[
            schemas.OrderItemOut(
                product_id=item.product_id,
                product_name=item.product.name,
                quantity=item.quantity,
                unit_price=item.unit_price,
            )
            for item in order.items
        ],
    )


@router.post("/", response_model=schemas.OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(order_in: schemas.OrderCreate, db: Session = Depends(get_db)):
    # 1. Validate customer exists
    customer = db.query(models.Customer).filter(models.Customer.id == order_in.customer_id).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found.")

    # 2. Validate every product exists AND has enough stock, BEFORE changing anything
    products_by_id = {}
    for item in order_in.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                                 detail=f"Product with id {item.product_id} not found.")
        if product.quantity < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(f"Insufficient stock for '{product.name}'. "
                        f"Requested {item.quantity}, only {product.quantity} available."),
            )
        products_by_id[item.product_id] = product

    # 3. Everything checks out -> create the order, reduce stock, compute total
    total_amount = 0.0
    new_order = models.Order(customer_id=customer.id, total_amount=0.0)
    db.add(new_order)
    db.flush()  # assigns new_order.id without committing yet

    for item in order_in.items:
        product = products_by_id[item.product_id]
        line_total = product.price * item.quantity
        total_amount += line_total

        order_item = models.OrderItem(
            order_id=new_order.id,
            product_id=product.id,
            quantity=item.quantity,
            unit_price=product.price,
        )
        db.add(order_item)

        product.quantity -= item.quantity  # reduce stock

    new_order.total_amount = total_amount

    db.commit()
    db.refresh(new_order)
    return _serialize_order(new_order)


@router.get("/", response_model=list[schemas.OrderOut])
def list_orders(db: Session = Depends(get_db)):
    orders = db.query(models.Order).order_by(models.Order.id.desc()).all()
    return [_serialize_order(o) for o in orders]


@router.get("/{order_id}", response_model=schemas.OrderOut)
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return _serialize_order(order)


@router.delete("/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_order(order_id: int, db: Session = Depends(get_db)):
    """
    Cancelling an order restores the stock it had reserved - this keeps
    inventory accurate instead of permanently losing those units.
    """
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    for item in order.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if product:
            product.quantity += item.quantity

    db.delete(order)  # cascade="all, delete-orphan" removes order_items too
    db.commit()
    return None
