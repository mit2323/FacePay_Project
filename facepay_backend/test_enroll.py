import cv2
from face_service import get_face_embedding

def capture_and_enroll():
    cap = cv2.VideoCapture(0) # 0 is usually the default laptop webcam
    print("Press 'Space' to capture your face, or 'q' to quit.")

    while True:
        ret, frame = cap.read()
        if not ret:
            break
            
        cv2.imshow("Face Enrollment", frame)
        key = cv2.waitKey(1)

        if key % 256 == 32: # Spacebar pressed
            print("Capturing and processing...")
            embedding = get_face_embedding(frame)
            
            if embedding:
                print(f"Success! Generated embedding vector of length: {len(embedding)}")
                print(f"First 5 values: {embedding[:5]}")
            else:
                print("No face detected. Try again.")
            break
            
        elif key % 256 == 113: # 'q' pressed
            break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    capture_and_enroll()