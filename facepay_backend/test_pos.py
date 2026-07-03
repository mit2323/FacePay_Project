import cv2
import requests
import time

BASE_URL = "http://127.0.0.1:8000"

def capture_photo(window_title, filename="temp_capture.jpg"):
    """Opens the webcam and waits for the user to press Space to take a photo."""
    cap = cv2.VideoCapture(0)
    print(f"\n---> {window_title}")
    print("Press 'Space' to capture your face...")
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        cv2.imshow(window_title, frame)
        
        # Wait for Spacebar (ASCII 32)
        if cv2.waitKey(1) % 256 == 32:
            cv2.imwrite(filename, frame)
            print(f"Photo saved as {filename}")
            break

    cap.release()
    cv2.destroyAllWindows()
    return filename

def run_test_flow():
    print("========================================")
    print("  FACEPAY CAMPUS - END TO END TEST      ")
    print("========================================\n")

    # --- 1. ENROLLMENT ---
    print("STEP 1: HR Enrollment")
    photo_path = capture_photo("Enrollment Camera - Look Straight")
    
    # We will use some default test data here
    user_data = {
        "employee_id": "EMP-1000",
        "name": "Mitesh Shirude",
        "role": "Software Engineer"
    }
    
    with open(photo_path, "rb") as img_file:
        files = {"file": (photo_path, img_file, "image/jpeg")}
        print("Sending registration data to API...")
        response = requests.post(f"{BASE_URL}/users/", data=user_data, files=files)
    
    if response.status_code == 200:
        user_info = response.json()
        print(f"✅ Success! User registered with ID: {user_info['id']}")
    else:
        print(f"❌ Registration Failed: {response.text}")
        return # Stop test if registration fails

    time.sleep(1)

    # --- 2. TOP UP WALLET ---
    print("\nSTEP 2: HR Credits Top-Up")
    print("Adding 500 Meal Credits to your wallet...")
    
    topup_data = {"category": "meal", "amount": 500.0}
    response = requests.post(f"{BASE_URL}/wallets/{user_info['id']}/topup", json=topup_data)
    
    if response.status_code == 200:
        print("✅ Success! Credits added.")
    else:
        print(f"❌ Top-up Failed: {response.text}")
        return

    time.sleep(2)

    # --- 3. FACE CHECKOUT ---
    print("\nSTEP 3: Cafeteria Point of Sale (POS)")
    print("Simulating a $150 meal purchase. Please verify identity.")
    checkout_photo = capture_photo("Cafeteria POS - Look to Pay", "checkout_capture.jpg")

    checkout_data = {
        "category": "meal",
        "amount": 150.0,
        "vendor_id": "CAFE-01"
    }

    with open(checkout_photo, "rb") as img_file:
        files = {"file": (checkout_photo, img_file, "image/jpeg")}
        print("Sending checkout frame to AI engine...")
        response = requests.post(f"{BASE_URL}/transactions/face-checkout", data=checkout_data, files=files)

    if response.status_code == 200:
        receipt = response.json()
        print("\n🎉 TRANSACTION APPROVED 🎉")
        print(f"Employee: {receipt['employee_name']}")
        print(f"Amount Deducted: ₹{receipt['amount_deducted']}")
        print(f"Remaining Balance: ₹{receipt['remaining_balance']}")
    else:
        print(f"\n❌ TRANSACTION DENIED ❌")
        print(f"Reason: {response.text}")

if __name__ == "__main__":
    run_test_flow()