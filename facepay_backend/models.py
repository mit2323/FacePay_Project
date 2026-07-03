from sqlalchemy import Column, Integer, String, Float, ForeignKey,DateTime
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector  # <-- The crucial pgvector import!
from database import Base
from sqlalchemy.sql import func
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(String, unique=True, index=True)
    name = Column(String)
    role = Column(String, default="employee")
    
    # This MUST be the Vector type, replacing the old String type
    face_embedding = Column(Vector(512), nullable=True)

    wallet = relationship("Wallet", back_populates="owner", uselist=False)

class Wallet(Base):
    __tablename__ = "wallets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    meal_credits = Column(Float, default=0.0)
    wellness_credits = Column(Float, default=0.0)
    beverage_credits = Column(Float, default=0.0)

    owner = relationship("User", back_populates="wallet")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    wallet_id = Column(Integer, ForeignKey("wallets.id"))
    amount = Column(Float)
    category = Column(String)
    vendor_id = Column(String)
    status = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())