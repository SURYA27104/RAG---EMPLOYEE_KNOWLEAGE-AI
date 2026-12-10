
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
)
from sqlalchemy.sql import func

from app.database.db import Base


class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)

    employee_id = Column(
        String(50),
        unique=True,
        nullable=False,
        index=True
    )

    full_name = Column(String(150), nullable=False)

    email = Column(
        String(150),
        unique=True,
        nullable=False,
        index=True
    )

    hashed_password = Column(String(255), nullable=False)

    department = Column(String(50), nullable=False)

    # Roles: admin, hr, manager, employee
    role = Column(
        String(30),
        nullable=False,
        default="employee"
    )

    # The employee's assigned reporting manager.
    # NULL for employees without an assigned manager,
    # including administrators and HR users.
    manager_id = Column(
        Integer,
        ForeignKey("employees.id"),
        nullable=True,
        index=True
    )

    is_active = Column(Boolean, default=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class LoginLog(Base):
    __tablename__ = "login_logs"

    id = Column(Integer, primary_key=True, index=True)

    employee_id = Column(
        Integer,
        ForeignKey("employees.id"),
        nullable=False
    )

    login_time = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
