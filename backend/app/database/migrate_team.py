
import sqlite3
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DB_PATH = PROJECT_ROOT / "data" / "employee_assistant.db"


def migrate():
    if not DB_PATH.exists():
        raise FileNotFoundError(f"Database not found: {DB_PATH}")

    conn = sqlite3.connect(DB_PATH)

    try:
        conn.execute("PRAGMA foreign_keys = ON")

        employee = conn.execute(
            """
            SELECT id, department
            FROM employees
            WHERE employee_id = ?
            """,
            ("EMP001",),
        ).fetchone()

        manager = conn.execute(
            """
            SELECT id, department, role
            FROM employees
            WHERE employee_id = ?
            """,
            ("MGR001",),
        ).fetchone()

        if not employee or not manager:
            raise ValueError(
                "EMP001 or MGR001 was not found. "
                "Check that both test accounts exist."
            )

        if manager[2].lower() != "manager":
            raise ValueError("MGR001 does not have the manager role.")

        if employee[1] != manager[1]:
            raise ValueError(
                "Employee and manager must belong to the same "
                "department for this test assignment."
            )

        columns = {
            row[1]
            for row in conn.execute("PRAGMA table_info(employees)")
        }

        if "manager_id" not in columns:
            conn.execute(
                """
                ALTER TABLE employees
                ADD COLUMN manager_id INTEGER
                REFERENCES employees(id)
                """
            )
            print("Added manager_id column.")

        conn.execute(
            """
            UPDATE employees
            SET manager_id = ?
            WHERE employee_id = ?
            """,
            (manager[0], "EMP001"),
        )

        conn.commit()

        print("Database migration completed successfully.")
        print("EMP001 is now assigned to MGR001.")

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


if __name__ == "__main__":
    migrate()
