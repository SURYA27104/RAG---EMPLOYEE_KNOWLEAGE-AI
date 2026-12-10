
import { useEffect, useRef, useState } from "react";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const DEPARTMENTS = [
  "HR",
  "IT",
  "Finance",
  "Development",
  "Marketing",
  "Administration",
];

const DOCUMENT_GROUPS = [
  "Company-wide",
  "HR",
  "IT",
  "Finance",
  "Development",
  "Marketing",
  "Administration",
  "Manager",
  "HR-only",
  "Admin-only",
];

// --------------------------------------------------
// API HELPER
// --------------------------------------------------

async function apiRequest(path, options = {}, token = null) {
  const headers = { ...options.headers };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || "Something went wrong.");
  }

  return data;
}

// --------------------------------------------------
// LOGIN
// --------------------------------------------------

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      sessionStorage.setItem("employee_token", data.access_token);

      onLogin(data.access_token, data.employee);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-5 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-bold text-white">
            AI
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            AI Employee Assistant
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Sign in to access your company workspace.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Company email
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Password
            </label>

            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            disabled={busy}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Authorized company employees only
        </p>
      </section>
    </main>
  );
}

// --------------------------------------------------
// HEADER
// --------------------------------------------------

function Header({ employee, onLogout }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div>
          <h1 className="text-xl font-bold text-blue-700">
            AI Employee Assistant
          </h1>

          <p className="text-xs text-slate-500">
            Company knowledge and employee support
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-semibold text-slate-800">
              {employee.name}
            </p>

            <p className="text-xs capitalize text-slate-500">
              {employee.role} · {employee.department}
            </p>
          </div>

          <button
            onClick={onLogout}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

// --------------------------------------------------
// COMMON DASHBOARD LAYOUT
// --------------------------------------------------

function DashboardLayout({ employee, onLogout, children }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header employee={employee} onLogout={onLogout} />

      <main className="mx-auto max-w-7xl px-5 py-7">
        {children}
      </main>
    </div>
  );
}

// --------------------------------------------------
// COMMON TABS
// --------------------------------------------------

function Tabs({ items, active, onChange }) {
  return (
    <nav className="mb-6 flex flex-wrap gap-2">
      {items.map(([value, label]) => (
        <button
          key={value}
          onClick={() => onChange(value)}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            active === value
              ? "bg-blue-600 text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}

// --------------------------------------------------
// COMMON PAGE HEADING
// --------------------------------------------------

function PageHeading({ eyebrow, title, description }) {
  return (
    <div className="mb-7">
      <p className="text-sm font-medium text-blue-600">{eyebrow}</p>

      <h2 className="mt-1 text-2xl font-bold">{title}</h2>

      <p className="mt-1 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

// --------------------------------------------------
// AI ASSISTANT CHAT
// --------------------------------------------------

function ChatPanel({ employee, token }) {
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I am your AI Employee Assistant. Ask me about company policies and procedures.",
      sources: [],
    },
  ]);

  const [busy, setBusy] = useState(false);
  const chatEnd = useRef(null);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function sendMessage(event) {
    event.preventDefault();

    const question = message.trim();

    if (!question || busy) return;

    setMessages((old) => [
      ...old,
      {
        role: "user",
        content: question,
        sources: [],
      },
    ]);

    setMessage("");
    setBusy(true);

    try {
      const data = await apiRequest(
        "/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: question,

            // Backend uses the authenticated account
            // for authorization, not this department field.
            department: employee.department,
          }),
        },
        token
      );

      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          content: data.answer,
          sources: data.sources || [],
        },
      ]);
    } catch (err) {
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          content: `Unable to answer: ${err.message}`,
          sources: [],
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex min-h-[650px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4">
        <h2 className="font-semibold">
          Company AI Assistant
        </h2>

        <p className="text-xs text-slate-500">
          Ask questions about company knowledge and procedures.
        </p>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50/70 p-5">
        {messages.map((item, index) => (
          <div
            key={index}
            className={`flex ${
              item.role === "user"
                ? "justify-end"
                : "justify-start"
            }`}
          >
            <div
              className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                item.role === "user"
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-800"
              }`}
            >
              {item.content}

              {item.sources?.length > 0 && (
                <div className="mt-3 border-t border-slate-200 pt-2">
                  <p className="mb-1 text-xs font-semibold text-slate-500">
                    Sources
                  </p>

                  {item.sources.map((source, index) => (
                    <p key={index} className="text-xs text-slate-500">
                      • {source.name}
                      {source.page ? ` — page ${source.page}` : ""}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <p className="text-sm text-slate-500">
            Searching company documents...
          </p>
        )}

        <div ref={chatEnd} />
      </div>

      <form
        onSubmit={sendMessage}
        className="border-t border-slate-200 p-4"
      >
        <div className="flex gap-3">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about company policies or procedures..."
            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />

          <button
            disabled={busy || !message.trim()}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </section>
  );
}

// --------------------------------------------------
// DOCUMENT UPLOAD
// --------------------------------------------------

function DocumentUpload({
  token,
  allowedDepartments = DOCUMENT_GROUPS,
}) {
  const [department, setDepartment] = useState(
    allowedDepartments[0] || "HR"
  );

  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!allowedDepartments.includes(department)) {
      setDepartment(allowedDepartments[0] || "HR");
    }
  }, [allowedDepartments, department]);

  async function upload(event) {
    event.preventDefault();

    if (!file) {
      setStatus("Please choose a document first.");
      return;
    }

    const form = new FormData();

    form.append("file", file);
    form.append("department", department);

    setBusy(true);
    setStatus("Uploading and indexing document...");

    try {
      const data = await apiRequest(
        "/api/documents/upload",
        {
          method: "POST",
          body: form,
        },
        token
      );

      setStatus(
        `${data.filename} indexed successfully. ${data.chunks_created} chunks created.`
      );

      setFile(null);
      event.target.reset();
    } catch (err) {
      setStatus(`Upload failed: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold">
        Upload company documents
      </h3>

      <p className="mt-1 text-sm text-slate-500">
        Supported formats: PDF, DOCX and TXT. Maximum size: 10 MB.
      </p>

      <form onSubmit={upload} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">
          Document access group

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3"
          >
            {allowedDepartments.map((item) => (
              <option key={item} value={item}>
                {{
                  Manager: "Manager — all departments",
                  "HR-only": "HR-only — Admin and HR",
                  "Admin-only": "Admin-only — Admin",
                }[item] || item}
              </option>
            ))}
          </select>
        </label>

        {department === "Manager" && (
          <p className="rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-800">
            This document is available to all Manager accounts across every
            department. Admins can also access it. HR and regular Employees
            cannot retrieve Manager-group documents.
          </p>
        )}

        {department === "HR-only" && (
          <p className="rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-800">
            This document is available only to HR and Admin accounts.
            Managers and regular Employees cannot retrieve it.
          </p>
        )}

        {department === "Admin-only" && (
          <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
            This document is restricted to Admin accounts only.
            Managers, HR and regular Employees cannot retrieve it.
          </p>
        )}

        <label className="block text-sm font-medium">
          Choose document

          <input
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={(e) =>
              setFile(e.target.files?.[0] || null)
            }
            className="mt-2 block w-full rounded-lg border border-slate-300 p-3 text-sm"
          />
        </label>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
        >
          {busy ? "Processing..." : "Upload and index"}
        </button>
      </form>

      {status && (
        <p
          className="mt-4 break-words text-sm text-slate-600"
          role="status"
        >
          {status}
        </p>
      )}

      <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
        The backend must independently enforce document upload
        permissions. This dropdown only controls the available
        frontend choices.
      </p>
    </section>
  );
}

// --------------------------------------------------
// EMPLOYEE MANAGEMENT AND TEAM DIRECTORY
// --------------------------------------------------

function EmployeeManagement({
  employee,
  token,
  mode = "manage",
}) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    employee_id: "",
    full_name: "",
    email: "",
    password: "",
    department: "IT",
    role: "employee",
    manager_employee_id: "",
  });

  const isAdmin = employee.role === "admin";
  const isHR = employee.role === "hr";

  const canCreate =
    mode === "manage" && (isAdmin || isHR);

  async function loadEmployees() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(
        "/api/auth/employees",
        {},
        token
      );

      setEmployees(data.employees || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEmployees();
  }, [token]);

  const availableManagers = employees.filter(
    (item) =>
      item.role === "manager" &&
      item.is_active &&
      item.department.toLowerCase() ===
        form.department.toLowerCase()
  );

  const filteredEmployees = employees.filter((item) => {
    const query = search.toLowerCase();

    return (
      item.name.toLowerCase().includes(query) ||
      item.employee_id.toLowerCase().includes(query) ||
      item.email.toLowerCase().includes(query) ||
      item.department.toLowerCase().includes(query) ||
      item.role.toLowerCase().includes(query)
    );
  });

  function updateField(event) {
    const { name, value } = event.target;

    setForm((old) => ({
      ...old,
      [name]: value,
    }));
  }

  async function createAccount(event) {
    event.preventDefault();

    setBusy(true);
    setError("");
    setStatus("");

    const payload = {
      ...form,
      manager_employee_id:
        form.role === "employee"
          ? form.manager_employee_id
          : null,
    };

    try {
      const data = await apiRequest(
        "/api/auth/employees",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
        token
      );

      setStatus(
        `${data.employee.name} (${data.employee.employee_id}) was created successfully.`
      );

      setForm({
        employee_id: "",
        full_name: "",
        email: "",
        password: "",
        department: "IT",
        role: "employee",
        manager_employee_id: "",
      });

      await loadEmployees();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">
              {mode === "team"
                ? "My Team"
                : "Employee Directory"}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {mode === "team"
                ? "Employees assigned to your manager account."
                : "View and manage company employee accounts."}
            </p>
          </div>

          <button
            onClick={loadEmployees}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh list"}
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-blue-50 p-4">
            <p className="text-sm text-blue-700">
              Visible records
            </p>

            <p className="mt-1 text-2xl font-bold text-blue-900">
              {employees.length}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Employees</p>

            <p className="mt-1 text-2xl font-bold">
              {employees.filter(
                (item) => item.role === "employee"
              ).length}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Managers</p>

            <p className="mt-1 text-2xl font-bold">
              {employees.filter(
                (item) => item.role === "manager"
              ).length}
            </p>
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {status && (
          <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
            {status}
          </p>
        )}

        <div className="mt-5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, employee ID, email, department or role..."
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading employee records...
          </p>
        ) : filteredEmployees.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No matching employee records found.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="px-3 py-3 font-medium">
                    Employee
                  </th>

                  <th className="px-3 py-3 font-medium">
                    Employee ID
                  </th>

                  <th className="px-3 py-3 font-medium">
                    Department
                  </th>

                  <th className="px-3 py-3 font-medium">
                    Role
                  </th>

                  <th className="px-3 py-3 font-medium">
                    Reporting manager
                  </th>

                  <th className="px-3 py-3 font-medium">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredEmployees.map((item) => (
                  <tr
                    key={item.employee_id}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="px-3 py-4">
                      <p className="font-medium text-slate-900">
                        {item.name}
                      </p>

                      <p className="text-xs text-slate-500">
                        {item.email}
                      </p>
                    </td>

                    <td className="px-3 py-4">
                      {item.employee_id}
                    </td>

                    <td className="px-3 py-4">
                      {item.department}
                    </td>

                    <td className="px-3 py-4 capitalize">
                      {item.role}
                    </td>

                    <td className="px-3 py-4">
                      {item.manager_employee_id || "—"}
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          item.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {item.is_active
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {canCreate && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h3 className="text-lg font-semibold">
              Create an account
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {isAdmin
                ? "Create employee, manager, HR or administrator accounts."
                : "HR can create employee and manager accounts."}
            </p>
          </div>

          <form
            onSubmit={createAccount}
            className="grid gap-4 md:grid-cols-2"
          >
            <label className="text-sm font-medium">
              Employee ID

              <input
                name="employee_id"
                value={form.employee_id}
                onChange={updateField}
                required
                minLength={2}
                maxLength={50}
                placeholder="EMP002"
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal"
              />
            </label>

            <label className="text-sm font-medium">
              Full name

              <input
                name="full_name"
                value={form.full_name}
                onChange={updateField}
                required
                placeholder="Employee full name"
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal"
              />
            </label>

            <label className="text-sm font-medium">
              Company email

              <input
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                required
                placeholder="employee@company.com"
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal"
              />
            </label>

            <label className="text-sm font-medium">
              Temporary password

              <input
                name="password"
                type="password"
                value={form.password}
                onChange={updateField}
                required
                minLength={8}
                maxLength={128}
                placeholder="Minimum 8 characters"
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal"
              />
            </label>

            <label className="text-sm font-medium">
              Department

              <select
                name="department"
                value={form.department}
                onChange={(event) => {
                  setForm((old) => ({
                    ...old,
                    department: event.target.value,
                    manager_employee_id: "",
                  }));
                }}
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 font-normal"
              >
                {DEPARTMENTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium">
              Account role

              <select
                name="role"
                value={form.role}
                onChange={(event) =>
                  setForm((old) => ({
                    ...old,
                    role: event.target.value,
                    manager_employee_id: "",
                  }))
                }
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 font-normal"
              >
                {isAdmin && (
                  <option value="admin">Admin</option>
                )}

                {isAdmin && (
                  <option value="hr">HR</option>
                )}

                <option value="manager">Manager</option>
                <option value="employee">Employee</option>
              </select>
            </label>

            {form.role === "employee" && (
              <label className="text-sm font-medium md:col-span-2">
                Reporting manager

                <select
                  name="manager_employee_id"
                  value={form.manager_employee_id}
                  onChange={updateField}
                  required
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 font-normal"
                >
                  <option value="">
                    Select a manager
                  </option>

                  {availableManagers.map((manager) => (
                    <option
                      key={manager.employee_id}
                      value={manager.employee_id}
                    >
                      {manager.name} — {manager.employee_id}
                    </option>
                  ))}
                </select>

                {availableManagers.length === 0 && (
                  <p className="mt-2 text-xs text-amber-700">
                    No active manager is available in this department.
                    Create a manager account first.
                  </p>
                )}
              </label>
            )}

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={
                  busy ||
                  (form.role === "employee" &&
                    availableManagers.length === 0)
                }
                className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
              >
                {busy
                  ? "Creating account..."
                  : "Create account"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

// --------------------------------------------------
// ADMIN DASHBOARD
// --------------------------------------------------

function AdminDashboard({ employee, token, onLogout }) {
  const [tab, setTab] = useState("overview");

  return (
    <DashboardLayout employee={employee} onLogout={onLogout}>
      <PageHeading
        eyebrow="Administrator workspace"
        title="Admin Dashboard"
        description="Manage employees, company knowledge and system access."
      />

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          ["overview", "Overview"],
          ["employees", "Employee Management"],
          ["documents", "Documents"],
          ["assistant", "AI Assistant"],
        ]}
      />

      {tab === "overview" && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Signed-in administrator
            </p>

            <h3 className="mt-2 text-xl font-bold">
              {employee.name}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {employee.email}
            </p>

            <p className="mt-4 text-sm">
              Department: <strong>{employee.department}</strong>
            </p>

            <p className="mt-1 text-sm">
              Role: <strong className="capitalize">{employee.role}</strong>
            </p>
          </div>

          <button
            onClick={() => setTab("employees")}
            className="rounded-2xl border border-blue-100 bg-blue-50 p-6 text-left hover:bg-blue-100"
          >
            <h3 className="font-semibold text-blue-900">
              Employee management
            </h3>

            <p className="mt-2 text-sm text-blue-800">
              View employees and create employee, manager, HR and admin accounts.
            </p>
          </button>

          <button
            onClick={() => setTab("documents")}
            className="rounded-2xl border border-slate-200 bg-white p-6 text-left hover:bg-slate-50"
          >
            <h3 className="font-semibold">
              Manage knowledge documents
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Upload PDF, DOCX and TXT documents for indexing.
            </p>
          </button>

          <button
            onClick={() => setTab("assistant")}
            className="rounded-2xl border border-slate-200 bg-white p-6 text-left hover:bg-slate-50"
          >
            <h3 className="font-semibold">
              Test the AI Assistant
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Ask questions using indexed company knowledge.
            </p>
          </button>
        </div>
      )}

      {tab === "employees" && (
        <EmployeeManagement employee={employee} token={token} />
      )}

      {tab === "documents" && (
        <DocumentUpload
          token={token}
          allowedDepartments={DOCUMENT_GROUPS}
        />
      )}

      {tab === "assistant" && (
        <ChatPanel employee={employee} token={token} />
      )}
    </DashboardLayout>
  );
}

// --------------------------------------------------
// HR DASHBOARD
// --------------------------------------------------

function HRDashboard({ employee, token, onLogout }) {
  const [tab, setTab] = useState("overview");

  return (
    <DashboardLayout employee={employee} onLogout={onLogout}>
      <PageHeading
        eyebrow="Human Resources workspace"
        title="HR Dashboard"
        description="Manage employee records and access HR knowledge assistance."
      />

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          ["overview", "Overview"],
          ["employees", "Employee Management"],
          ["documents", "Documents"],
          ["assistant", "AI Assistant"],
        ]}
      />

      {tab === "overview" && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Signed-in HR user
            </p>

            <h3 className="mt-2 text-xl font-bold">
              {employee.name}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {employee.email}
            </p>

            <p className="mt-4 text-sm">
              Department: <strong>{employee.department}</strong>
            </p>
          </div>

          <button
            onClick={() => setTab("employees")}
            className="rounded-2xl border border-blue-100 bg-blue-50 p-6 text-left hover:bg-blue-100"
          >
            <h3 className="font-semibold text-blue-900">
              Employee directory
            </h3>

            <p className="mt-2 text-sm text-blue-800">
              View all employee records and create employee or manager accounts.
            </p>
          </button>

          <button
            onClick={() => setTab("documents")}
            className="rounded-2xl border border-slate-200 bg-white p-6 text-left hover:bg-slate-50"
          >
            <h3 className="font-semibold">
              HR Documents
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Upload HR policies, leave procedures and employee documents.
            </p>
          </button>

          <button
            onClick={() => setTab("assistant")}
            className="rounded-2xl border border-slate-200 bg-white p-6 text-left hover:bg-slate-50"
          >
            <h3 className="font-semibold">
              HR AI Assistant
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Ask questions about HR policies, leave, attendance and employee procedures.
            </p>
          </button>
        </div>
      )}

      {tab === "employees" && (
        <EmployeeManagement employee={employee} token={token} />
      )}

      {tab === "documents" && (
        <DocumentUpload
          token={token}
          allowedDepartments={["HR"]}
        />
      )}

      {tab === "assistant" && (
        <ChatPanel employee={employee} token={token} />
      )}
    </DashboardLayout>
  );
}

// --------------------------------------------------
// MANAGER DASHBOARD
// --------------------------------------------------

function ManagerDashboard({ employee, token, onLogout }) {
  const [tab, setTab] = useState("overview");

  return (
    <DashboardLayout employee={employee} onLogout={onLogout}>
      <PageHeading
        eyebrow="Management workspace"
        title={`Welcome, ${employee.name}`}
        description="View your assigned team and access the company assistant."
      />

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          ["overview", "Overview"],
          ["team", "My Team"],
          ["assistant", "AI Assistant"],
        ]}
      />

      {tab === "overview" && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-semibold">
              Manager profile
            </h3>

            <p className="mt-3 text-sm text-slate-500">
              Employee ID
            </p>

            <p className="font-semibold">
              {employee.employee_id}
            </p>

            <p className="mt-3 text-sm text-slate-500">
              Department
            </p>

            <p className="font-semibold">
              {employee.department}
            </p>
          </div>

          <button
            onClick={() => setTab("team")}
            className="rounded-2xl border border-blue-100 bg-blue-50 p-6 text-left hover:bg-blue-100"
          >
            <h3 className="font-semibold text-blue-900">
              View my team
            </h3>

            <p className="mt-2 text-sm text-blue-800">
              View employees assigned to your manager account.
            </p>
          </button>
        </div>
      )}

      {tab === "team" && (
        <EmployeeManagement
          employee={employee}
          token={token}
          mode="team"
        />
      )}

      {tab === "assistant" && (
        <ChatPanel employee={employee} token={token} />
      )}
    </DashboardLayout>
  );
}

// --------------------------------------------------
// EMPLOYEE DASHBOARD
// --------------------------------------------------

function EmployeeDashboard({ employee, token, onLogout }) {
  return (
    <DashboardLayout employee={employee} onLogout={onLogout}>
      <PageHeading
        eyebrow="Employee workspace"
        title={`Welcome, ${employee.name}`}
        description="Your company knowledge assistant."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">
            Employee ID
          </p>

          <p className="mt-1 font-semibold">
            {employee.employee_id}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">
            Department
          </p>

          <p className="mt-1 font-semibold">
            {employee.department}
          </p>
        </div>
      </div>

      <ChatPanel employee={employee} token={token} />
    </DashboardLayout>
  );
}

// --------------------------------------------------
// MAIN APPLICATION
// --------------------------------------------------

function App() {
  const [token, setToken] = useState(() =>
    sessionStorage.getItem("employee_token")
  );

  const [employee, setEmployee] = useState(null);
  const [checking, setChecking] = useState(Boolean(token));
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }

    let active = true;

    apiRequest("/api/auth/me", {}, token)
      .then((profile) => {
        if (active) {
          setEmployee(profile);
          setSessionError("");
        }
      })
      .catch(() => {
        if (active) {
          sessionStorage.removeItem("employee_token");
          setToken(null);
          setEmployee(null);

          setSessionError(
            "Your session expired. Please sign in again."
          );
        }
      })
      .finally(() => {
        if (active) {
          setChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  function handleLogin(newToken, profile) {
    setToken(newToken);
    setEmployee(profile);
    setChecking(false);
  }

  function logout() {
    sessionStorage.removeItem("employee_token");
    setToken(null);
    setEmployee(null);
    setSessionError("");
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        Checking your session...
      </div>
    );
  }

  if (!token || !employee) {
    return (
      <>
        {sessionError && (
          <p className="bg-amber-50 p-3 text-center text-sm text-amber-800">
            {sessionError}
          </p>
        )}

        <Login onLogin={handleLogin} />
      </>
    );
  }

  switch (employee.role) {
    case "admin":
      return (
        <AdminDashboard
          employee={employee}
          token={token}
          onLogout={logout}
        />
      );

    case "hr":
      return (
        <HRDashboard
          employee={employee}
          token={token}
          onLogout={logout}
        />
      );

    case "manager":
      return (
        <ManagerDashboard
          employee={employee}
          token={token}
          onLogout={logout}
        />
      );

    case "employee":
      return (
        <EmployeeDashboard
          employee={employee}
          token={token}
          onLogout={logout}
        />
      );

    default:
      return (
        <div className="p-10 text-center">
          <p>Your account has an unrecognized role.</p>

          <button
            onClick={logout}
            className="mt-4 text-blue-600 underline"
          >
            Sign out
          </button>
        </div>
      );
  }
}

export default App;
