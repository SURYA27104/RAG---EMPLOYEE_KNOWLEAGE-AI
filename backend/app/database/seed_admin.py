
import os
from pathlib import Path

from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[3]
load_dotenv(PROJECT_ROOT / ".env", override=True)

from app.database.db import SessionLocal
from app.database.models import Employee
from app.auth.security import hash_password


def create_admin():
    db = SessionLocal()

    try:
        email = os.getenv("ADMIN_EMAIL", "").strip().lower()
        password = os.getenv("ADMIN_PASSWORD", "")
        name = os.getenv("ADMIN_NAME", "System Administrator")

        if not email or not password:
            raise ValueError("ADMIN_EMAIL and ADMIN_PASSWORD are required.")

        if len(password) < 12:
            raise ValueError("Admin password must be at least 12 characters.")

        existing = db.query(Employee).filter(
            Employee.email == email
        ).first()

        if existing:
            print("Administrator account already exists.")
            return

        admin = Employee(
            employee_id="ADMIN001",
            full_name=name,
            email=email,
            hashed_password=hash_password(password),
            department="Administration",
            role="admin",
            is_active=True,
        )

        db.add(admin)
        db.commit()

        print("Administrator account created successfully.")
        print("Email:", email)
        print("Employee ID: ADMIN001")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
