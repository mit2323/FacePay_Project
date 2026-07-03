# 💳 FacePay Campus (Backend Architecture)

An enterprise-grade, asynchronous Point-of-Sale (POS) backend that processes cafeteria and campus transactions using facial recognition. 

Unlike traditional synchronous APIs that freeze during heavy ML inference, this architecture decouples the web server from the AI engine using **Celery** and **Redis**, allowing for highly scalable, real-time checkout processing. Facial embeddings are stored and queried using native vector mathematics in **PostgreSQL (pgvector)**.

---

## 🏗️ System Architecture

```text
[ React Frontend ] 
        │  (Multipart Form Data: Image + Transaction Details)
        ▼
[ FastAPI Server ] ──(Immediate 200 OK or Task ID)──► [ Client ]
        │
        │ (Task Payload)
        ▼
[ Redis Broker ] ◄──(Polls for jobs)── [ Celery Worker ]
                                             │
                                             ├─► 1. Anti-Spoofing & Liveness Check
                                             ├─► 2. DeepFace (Facenet512) Feature Extraction
                                             │
                                             ▼
                                [ PostgreSQL + pgvector ]
                             (Native Cosine Distance Vector Match)
                                             │
                                             ▼
                             (Updates Wallets & Transaction Ledgers)
🚀 Key Engineering HighlightsAsynchronous AI Processing: Offloaded heavy Facenet512 neural network inference to background worker processes via Celery and Redis. This prevents the FastAPI event loop from blocking, ensuring high API throughput during concurrent checkouts.Database-Level Vector Matching: Migrated from O(N) Python array looping to native database querying using PostgreSQL pgvector. Calculates the Cosine Distance of 512-dimensional facial embeddings directly within the database engine for instant O(1) matching.Dockerized Infrastructure: Standardized the database and message broker environments using Docker, ensuring consistent deployment across different development machines.Relational Wallet Management: Implemented a robust SQLAlchemy schema supporting multiple digital wallet categories (Meal Credits, Wellness, Beverage) and immutable transaction ledgers.💻 Tech StackAPI Framework: FastAPI, UvicornAI & Computer Vision: DeepFace, OpenCV, SciPy (Facenet512 model)Message Broker: Redis, Celery (Eventlet for Windows async support)Database: PostgreSQL, pgvector, SQLAlchemy (ORM)Infrastructure: Docker🛠️ Local Setup & Installation1. PrerequisitesPython 3.10+Docker Desktop (Running)2. Infrastructure Setup (Docker)Spin up the password-protected Redis broker and the PostgreSQL vector database:Bash# Start Redis
docker run -d --name facepay_redis -p 6380:6379 redis:alpine redis-server --requirepass "facepay123"

# Start PostgreSQL with pgvector
docker run --name facepay_db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=facepay_campus -p 5433:5432 -d pgvector/pgvector:pg16

# Enable vector extension inside Postgres
docker exec -it facepay_db psql -U postgres -d facepay_campus -c "CREATE EXTENSION vector;"
3. Backend SetupClone the repository and install dependencies:Bashpython -m venv venv
source venv/Scripts/activate  # (Windows: .\venv\Scripts\Activate.ps1)
pip install -r requirements.txt
4. Running the MicroservicesYou must run the API and the Background Worker in two separate terminals.Terminal 1 (FastAPI Server):Bashuvicorn main:app --reload
Terminal 2 (Celery Worker):Bashpython -m celery -A celery_worker.celery_app worker --loglevel=info -P eventlet
📡 Core API EndpointsMethodEndpointDescriptionPOST/users/Registers a new employee, extracts 512D face vector, and initializes digital wallets.POST/wallets/{user_id}/topupAdds funds to specific wallet categories (meal, wellness, etc.).POST/transactions/face-checkout[ASYNC] Accepts webcam frame, pushes to Redis queue, performs DB vector match, and deducts funds.🔮 Future ImprovementsComplete implementation of 3D depth-map liveness testing to prevent photo-spoofing.Integrate AWS S3 bucket for secure, long-term storage of unauthorized attempt frames.Implement JWT Authentication for Admin dashboard routes.
### **Step 3: Commit and Push the README**
Once you save the `README.md` file in VS Code, open your terminal and run these three commands to push the new file to GitHub:

```bash
git add README.md
git commit -m "Added professional README detailing system architecture"
git push