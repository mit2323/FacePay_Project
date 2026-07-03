import json
import numpy as np
import cv2
import os
import shutil  # BUG 1 FIXED: Added missing import
from celery_worker import process_face_checkout_task
from fastapi import FastAPI, Depends, HTTPException, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware  # BUG 2 FIXED: Added CORS import
from sqlalchemy.orm import Session

import models, schemas
from database import engine, get_db
from face_service import is_face_real, get_face_embedding, verify_face

# Create the database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="FacePay Campus API")

# BUG 2 FIXED: Added CORS configuration for React integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/users/")
async def register_user(
    employee_id: str = Form(...),
    name: str = Form(...),
    role: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db) 
):
    # Check if employee already exists
    existing_user = db.query(models.User).filter(models.User.employee_id == employee_id).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Employee ID already registered")

    # Save temp file to extract embedding
    temp_path = f"temp_{file.filename}"
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Get face embedding vector
    embedding = get_face_embedding(temp_path)
    os.remove(temp_path)

    if embedding is None:
        raise HTTPException(status_code=400, detail="Could not detect a clear face in the enrollment photo.")

    # Create new user with native vector array
    new_user = models.User(
        employee_id=employee_id,
        name=name,
        role=role,
        face_embedding=embedding 
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # BUG 3 FIXED: Initialize specific category credits instead of a generic balance
    new_wallet = models.Wallet(
        user_id=new_user.id, 
        meal_credits=0.0,
        wellness_credits=0.0,
        beverage_credits=0.0
    )
    db.add(new_wallet)
    db.commit()

    return {"id": new_user.id, "name": new_user.name, "status": "Successfully enrolled"}

@app.post("/wallets/{user_id}/topup")
def top_up_wallet(user_id: int, topup: schemas.WalletTopUp, db: Session = Depends(get_db)):
    wallet = db.query(models.Wallet).filter(models.Wallet.user_id == user_id).first()
    if not wallet:
        raise HTTPException(status_code=404, detail="Wallet not found")

    if topup.category == "meal":
        wallet.meal_credits += topup.amount
    elif topup.category == "wellness":
        wallet.wellness_credits += topup.amount
    elif topup.category == "beverage":
        wallet.beverage_credits += topup.amount
    else:
        raise HTTPException(status_code=400, detail="Invalid category")

    db.commit()
    return {"message": "Top up successful", "wallet_id": wallet.id}

@app.post("/transactions/{user_id}/checkout")
def process_checkout(user_id: int, transaction: schemas.TransactionCreate, db: Session = Depends(get_db)):
    wallet = db.query(models.Wallet).filter(models.Wallet.user_id == user_id).first()
    if not wallet:
        raise HTTPException(status_code=404, detail="Wallet not found")

    # Check balance and deduct
    if transaction.category == "meal" and wallet.meal_credits >= transaction.amount:
        wallet.meal_credits -= transaction.amount
    elif transaction.category == "wellness" and wallet.wellness_credits >= transaction.amount:
        wallet.wellness_credits -= transaction.amount
    elif transaction.category == "beverage" and wallet.beverage_credits >= transaction.amount:
        wallet.beverage_credits -= transaction.amount
    else:
        raise HTTPException(status_code=400, detail="Insufficient funds or invalid category")

    # Log the transaction
    new_txn = models.Transaction(
        wallet_id=wallet.id,
        amount=transaction.amount,
        category=transaction.category,
        vendor_id=transaction.vendor_id,
        status="APPROVED"
    )
    db.add(new_txn)
    db.commit()

    return {"message": "Transaction successful", "amount_deducted": transaction.amount}

@app.post("/transactions/face-checkout")
async def face_checkout(
    category: str = Form(...),
    amount: float = Form(...),
    vendor_id: str = Form(...),
    file: UploadFile = File(...)
):

    # Save checkout image temporarily
    temp_path = f"checkout_{file.filename}"
    with open(temp_path, "wb") as buffer:
        import shutil
        shutil.copyfileobj(file.file, buffer)

    try:
        # 1. Send the heavy job to the Celery Background Worker via Redis
        print("\n[API] 📨 Sending face scan to background worker...")
        task = process_face_checkout_task.delay(temp_path, amount, category, vendor_id)
        
        # 2. Wait for the worker to finish processing (timeout after 30 seconds)
        result = task.get(timeout=90)
        
        # 3. Read the worker's response
        if result.get("status") == "APPROVED":
            return result
        else:
            raise HTTPException(status_code=400, detail=result.get("detail"))

    except Exception as e:
        # Clean up file if something completely breaks
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise HTTPException(status_code=500, detail=str(e))
# Add this endpoint to the bottom of main.py
@app.get("/admin/users")
def get_all_users(db: Session = Depends(get_db)):
    """Fetches all users and their wallet balances."""
    users = db.query(models.User).all()
    result = []
    for u in users:
        result.append({
            "id": u.id,
            "employee_id": u.employee_id,
            "name": u.name,
            "role": u.role,
            "meal_credits": u.wallet.meal_credits if u.wallet else 0,
            "wellness_credits": u.wallet.wellness_credits if u.wallet else 0,
            "beverage_credits": u.wallet.beverage_credits if u.wallet else 0
        })
    return result

@app.get("/admin/transactions")
def get_all_transactions(db: Session = Depends(get_db)):
    """Fetches all transactions and joins the user's name."""
    # We join Transactions -> Wallets -> Users to get the Employee Name
    results = (
        db.query(models.Transaction, models.User.name)
        .join(models.Wallet, models.Transaction.wallet_id == models.Wallet.id)
        .join(models.User, models.Wallet.user_id == models.User.id)
        .order_by(models.Transaction.created_at.desc())
        .limit(50)
        .all()
    )
    
    return [
        {
            "id": t.id,
            "employee_name": name,
            "amount": t.amount,
            "category": t.category,
            "status": t.status,
            "timestamp": t.created_at
        } for t, name in results
    ]