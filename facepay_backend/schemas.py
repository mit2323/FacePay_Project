from pydantic import BaseModel
from typing import Optional

# User Schemas
class UserCreate(BaseModel):
    employee_id: str
    name: str
    role: Optional[str] = "employee"

class UserResponse(BaseModel):
    id: int
    employee_id: str
    name: str
    
    class Config:
        from_attributes = True

# Wallet Schemas
class WalletTopUp(BaseModel):
    category: str
    amount: float

# Transaction Schemas
class TransactionCreate(BaseModel):
    category: str
    amount: float
    vendor_id: str