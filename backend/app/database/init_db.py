
from app.database.db import Base, engine
from app.database.models import Employee, LoginLog


def initialize_database():
    Base.metadata.create_all(bind=engine)
    print("Employee database initialized successfully.")


if __name__ == "__main__":
    initialize_database()
