from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Your PostgreSQL connection string
SQLALCHEMY_DATABASE_URL = "postgresql://postgres:postgres@localhost:5433/facepay_campus"

# Remove the connect_args completely for PostgreSQL!
engine = create_engine(SQLALCHEMY_DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()