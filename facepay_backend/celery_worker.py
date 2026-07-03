import os
from celery import Celery
from database import SessionLocal
import models
from face_service import is_face_real, verify_face

# 1. Initialize Celery pointing to your Docker Redis container
celery_app = Celery(
    "facepay_tasks",
    broker="redis://:facepay123@localhost:6380/0",
    backend="redis://:facepay123@localhost:6380/0"
)

# 2. Define the heavy background task
@celery_app.task(name="process_face_checkout")
def process_face_checkout_task(temp_path: str, amount: float, category: str, vendor_id: str):
    """
    This function runs completely independently of FastAPI.
    It takes the saved image path, does the AI math, and updates the DB.
    """
    # Background tasks need their own dedicated database session
    db = SessionLocal()
    
    try:
        # Liveness check 
        is_real, _ = is_face_real(temp_path)
        if not is_real:
            return {"status": "DENIED", "detail": "Spoofing detected."}

        # High-speed vector match
        user, error_msg = verify_face(temp_path, db)
        if error_msg:
            return {"status": "DENIED", "detail": error_msg}

        # Financial Transaction logic
        wallet = user.wallet
        remaining_balance = 0.0

        if category == "meal":
            if wallet.meal_credits < amount:
                return {"status": "DENIED", "detail": "Insufficient meal credits."}
            wallet.meal_credits -= amount
            remaining_balance = wallet.meal_credits
        elif category == "wellness":
            if wallet.wellness_credits < amount:
                return {"status": "DENIED", "detail": "Insufficient wellness credits."}
            wallet.wellness_credits -= amount
            remaining_balance = wallet.wellness_credits
        elif category == "beverage":
            if wallet.beverage_credits < amount:
                return {"status": "DENIED", "detail": "Insufficient beverage credits."}
            wallet.beverage_credits -= amount
            remaining_balance = wallet.beverage_credits
        else:
            return {"status": "DENIED", "detail": "Invalid category."}
        
        new_transaction = models.Transaction(
            wallet_id=wallet.id,
            amount=amount,
            category=category,
            vendor_id=vendor_id,
            status="APPROVED"
        )
        db.add(new_transaction)
        db.commit()

        # The data returned here gets sent back to Redis, waiting for FastAPI to ask for it
        return {
            "status": "APPROVED",
            "employee_name": user.name,
            "amount_deducted": amount,
            "remaining_balance": remaining_balance
        }

    except Exception as e:
        return {"status": "ERROR", "detail": str(e)}
        
    finally:
        db.close()
        # Ensure the heavy image file is deleted from disk after processing
        if os.path.exists(temp_path):
            os.remove(temp_path)