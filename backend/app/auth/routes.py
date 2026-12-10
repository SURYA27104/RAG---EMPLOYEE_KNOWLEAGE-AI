
import jwt

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database.db import get_db
from app.database.models import Employee
from app.auth.security import (
    verify_password,
    hash_password,
    create_access_token,
    decode_access_token,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

bearer_scheme = HTTPBearer()


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class CreateEmployeeRequest(BaseModel):
    employee_id: str = Field(min_length=2, max_length=50)
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    department: str = Field(min_length=2, max_length=50)
    role: Literal["admin", "hr", "manager", "employee"] = "employee"
    manager_employee_id: str | None = None


def get_current_employee(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    credentials_error = HTTPException(
        status_code=401,
        detail="Invalid or expired authentication token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = decode_access_token(credentials.credentials)
        employee_id = payload.get("sub")

        if employee_id is None:
            raise credentials_error

        employee = db.query(Employee).filter(
            Employee.id == int(employee_id)
        ).first()

        if not employee or not employee.is_active:
            raise credentials_error

        return employee

    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise credentials_error


def require_admin(
    employee: Employee = Depends(get_current_employee),
):
    if employee.role.lower() != "admin":
        raise HTTPException(
            status_code=403,
            detail="Administrator access required.",
        )

    return employee


def require_admin_or_hr(
    employee: Employee = Depends(get_current_employee),
):
    if employee.role.lower() not in ["admin", "hr"]:
        raise HTTPException(
            status_code=403,
            detail="Administrator or HR access required.",
        )

    return employee


@router.post("/login")
def login(
    request: LoginRequest,
    db: Session = Depends(get_db),
):
    email = str(request.email).lower()

    employee = db.query(Employee).filter(
        Employee.email == email
    ).first()

    if not employee or not verify_password(
        request.password,
        employee.hashed_password,
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password.",
        )

    if not employee.is_active:
        raise HTTPException(
            status_code=403,
            detail="Your account is inactive.",
        )

    token = create_access_token({
        "sub": str(employee.id),
        "role": employee.role,
    })

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "employee": {
            "employee_id": employee.employee_id,
            "name": employee.full_name,
            "email": employee.email,
            "department": employee.department,
            "role": employee.role,
        },
    }


@router.get("/me")
def my_profile(
    employee: Employee = Depends(get_current_employee),
):
    return {
        "employee_id": employee.employee_id,
        "name": employee.full_name,
        "email": employee.email,
        "department": employee.department,
        "role": employee.role,
    }


@router.post("/employees", status_code=201)
def create_employee(
    request: CreateEmployeeRequest,
    creator: Employee = Depends(require_admin_or_hr),
    db: Session = Depends(get_db),
):
    employee_id = request.employee_id.strip()
    full_name = request.full_name.strip()
    email = str(request.email).lower()
    department = request.department.strip()
    role = request.role.lower()

    if not employee_id or not full_name or not department:
        raise HTTPException(
            status_code=422,
            detail="Employee ID, name and department cannot be blank.",
        )

    # HR can create employees and managers, but not Admin or HR accounts.
    if creator.role.lower() == "hr" and role not in ["employee", "manager"]:
        raise HTTPException(
            status_code=403,
            detail="HR cannot create Admin or HR accounts.",
        )

    existing_id = db.query(Employee).filter(
        Employee.employee_id == employee_id
    ).first()

    if existing_id:
        raise HTTPException(
            status_code=409,
            detail="Employee ID already exists.",
        )

    existing_email = db.query(Employee).filter(
        Employee.email == email
    ).first()

    if existing_email:
        raise HTTPException(
            status_code=409,
            detail="Email address is already registered.",
        )

    assigned_manager = None

    if role == "employee":
        if not request.manager_employee_id:
            raise HTTPException(
                status_code=422,
                detail="Assign a reporting manager to this employee.",
            )

        assigned_manager = db.query(Employee).filter(
            Employee.employee_id == request.manager_employee_id.strip()
        ).first()

        if (
            not assigned_manager
            or not assigned_manager.is_active
            or assigned_manager.role.lower() != "manager"
        ):
            raise HTTPException(
                status_code=422,
                detail="The specified reporting manager is not valid or active.",
            )

        if assigned_manager.department.lower() != department.lower():
            raise HTTPException(
                status_code=422,
                detail="Employee and manager must belong to the same department.",
            )

    elif request.manager_employee_id:
        raise HTTPException(
            status_code=422,
            detail="Only employee accounts can be assigned to a manager.",
        )

    employee = Employee(
        employee_id=employee_id,
        full_name=full_name,
        email=email,
        hashed_password=hash_password(request.password),
        department=department,
        role=role,
        manager_id=assigned_manager.id if assigned_manager else None,
        is_active=True,
    )

    try:
        db.add(employee)
        db.commit()
        db.refresh(employee)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Employee ID or email already exists.",
        )

    return {
        "message": "Account created successfully.",
        "employee": {
            "employee_id": employee.employee_id,
            "name": employee.full_name,
            "email": employee.email,
            "department": employee.department,
            "role": employee.role,
            "manager_employee_id": (
                assigned_manager.employee_id if assigned_manager else None
            ),
        },
    }


@router.get("/employees")
def list_employees(
    current_user: Employee = Depends(get_current_employee),
    db: Session = Depends(get_db),
):
    role = current_user.role.lower()

    if role in ["admin", "hr"]:
        employees = db.query(Employee).order_by(
            Employee.created_at.desc()
        ).all()

    elif role == "manager":
        employees = db.query(Employee).filter(
            Employee.manager_id == current_user.id
        ).order_by(Employee.created_at.desc()).all()

    else:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view employee records.",
        )

    results = []

    for employee in employees:
        manager = None

        if employee.manager_id:
            manager = db.query(Employee).filter(
                Employee.id == employee.manager_id
            ).first()

        results.append({
            "employee_id": employee.employee_id,
            "name": employee.full_name,
            "email": employee.email,
            "department": employee.department,
            "role": employee.role,
            "manager_employee_id": (
                manager.employee_id if manager else None
            ),
            "is_active": employee.is_active,
        })

    return {
        "total": len(results),
        "employees": results,
    }
