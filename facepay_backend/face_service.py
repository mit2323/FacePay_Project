import cv2
from deepface import DeepFace
from scipy.spatial.distance import cosine
from sqlalchemy.orm import Session
MODEL_NAME = "Facenet512"

from models import User  # <-- THIS IS THE FIX
def is_face_real(image_frame):
    """
    DEV MODE: 100% Guaranteed Pass. 
    Bypasses the strict 2D webcam anti-spoofing so you can test the database and payment logic.
    """
    print("\n[DEV BYPASS] 🚨 Anti-spoofing disabled for local testing. Forcing approval. 🚨\n")
    
    # Always returns True and a 99% fake confidence score
    return True, 0.99

def get_face_embedding(image_frame):
    """
    Takes an OpenCV image frame, detects the face, and returns a 1D embedding vector.
    """
    try:
        embedding_objs = DeepFace.represent(
            img_path=image_frame, 
            model_name=MODEL_NAME, 
            enforce_detection=True
        )
        embedding = embedding_objs[0]["embedding"]
        return embedding
    except ValueError:
        return None

def verify_face(image_path, db: Session, distance_threshold=0.4):
    """
    Finds the closest matching user vector directly inside PostgreSQL using pgvector.
    """
    # 1. Extract embedding from the checkout photo
    current_embedding = get_face_embedding(image_path)
    if current_embedding is None:
        return None, "No face detected in the frame."

    # 2. Query PostgreSQL using native cosine distance sorting
    # This replaces the Python 'for' loop entirely!
    closest_user = (
        db.query(User)
        .order_by(User.face_embedding.cosine_distance(current_embedding))
        .first()
    )

    if not closest_user:
        return None, "No registered users found in the database."

    # 3. Calculate the exact distance for the closest user to verify against threshold
    # pgvector lets us compute this directly or we can let the database filter it.
    # To check if it's a solid match, we fetch the distance:
    raw_distance = cosine(closest_user.face_embedding, current_embedding)

    print(f"\n[DB VECTOR MATCH] Match found: {closest_user.name} | Cosine Distance: {raw_distance:.4f}")

    if raw_distance <= distance_threshold:
        return closest_user, None
    else:
        return None, "Face verified, but no matching employee profile meets the confidence threshold."