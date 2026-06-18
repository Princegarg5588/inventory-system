"""
database.py
------------
Sets up the connection between our FastAPI app and the PostgreSQL database.

Key idea for beginners:
- SQLAlchemy is an ORM (Object Relational Mapper). It lets us write Python
  classes (see models.py) instead of raw SQL, and it translates our Python
  code into SQL queries behind the scenes.
- DATABASE_URL is read from an environment variable so we NEVER hardcode
  passwords in the code. In docker-compose.yml / .env we set this value.
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Example value (set in .env / docker-compose):
# postgresql://app_user:app_password@db:5432/inventory_db
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/inventory_db",
)

# The "engine" is the object SQLAlchemy uses to talk to PostgreSQL.
engine = create_engine(DATABASE_URL)

# A "session" is a temporary workspace for talking to the DB (read/write).
# We create a new one per request (see get_db() dependency below).
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# All our ORM model classes (Product, Customer, Order...) will inherit
# from this Base class so SQLAlchemy knows about them.
Base = declarative_base()


def get_db():
    """
    FastAPI "dependency" function.
    For every API request, FastAPI calls this, hands the resulting
    session to our route function, and closes it afterwards -
    even if an error occurs. This avoids leaking DB connections.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
