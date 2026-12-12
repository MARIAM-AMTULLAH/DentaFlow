# 🦷 DentaFlow — Dental Clinic Management System

A full-stack web application that digitizes the day-to-day operations of a dental clinic: patient records, treatment plans, installment schedules, payments with printable receipts, expenses, staff, financial reports and an audit trail — with **role-based access control enforced on the API**.

Built for a real clinic workflow (*Smile With Dr. Asha*) as a 6th-semester Software Engineering project.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=node.js&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL_Server-T--SQL-CC2927?logo=microsoftsqlserver&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT_+_bcrypt-000000?logo=jsonwebtokens)
![Bootstrap](https://img.shields.io/badge/UI-React_Bootstrap-7952B3?logo=bootstrap&logoColor=white)
[![API tests](https://github.com/MARIAM-AMTULLAH/DentaFlow/actions/workflows/api-tests.yml/badge.svg)](https://github.com/MARIAM-AMTULLAH/DentaFlow/actions/workflows/api-tests.yml)

---

## 📸 Screenshots

**Dashboard**

![Dashboard](docs/screenshots/dashboard.png)

| Patients | Treatments |
|---|---|
| ![Patients](docs/screenshots/patients.png) | ![Treatments](docs/screenshots/treatments.png) |

| Installments | Payments |
|---|---|
| ![Installments](docs/screenshots/installments.png) | ![Payments](docs/screenshots/payments.png) |

| Financial reports | Activity logs |
|---|---|
| ![Reports](docs/screenshots/reports.png) | ![Activity logs](docs/screenshots/activity-logs.png) |

<details>
<summary>More screenshots (expenses, staff, user management)</summary>

![Expenses](docs/screenshots/expenses.png)
![Staff](docs/screenshots/staff.png)
![Users](docs/screenshots/users.png)

</details>

---

## 🎯 Problem

Many small clinics track patients, long treatments (like braces) and installment payments in registers or spreadsheets. That makes it hard to know **who still owes money**, which installments are overdue, and how much the clinic actually collected each month. DentaFlow puts all of this in one system with proper access control and an audit log.

## ✨ Features

- **Authentication** — JWT login, bcrypt password hashing, change password, auto-logout on expired sessions
- **Role-based access** — Administrator, Receptionist and Dentist see and do different things; checked on both the frontend routes *and* the backend API
- **Patients** — add, edit, search, activate/deactivate, full treatment & payment history per patient
- **Treatments** — treatment types (Braces, Cleaning, General…), total cost, discount, remaining balance
- **Installments** — payment schedules with due dates, created inside SQL transactions
- **Payments** — record payments, printable receipts, admin-only payment reversal (reversed payments are excluded from totals)
- **Expenses & Staff** — clinic expense tracking and staff records
- **Dashboard & Reports** — summary cards, monthly collections, outstanding balances, collections by treatment category
- **Activity logs** — every important action is logged; a database trigger protects the log from being edited or deleted

## 👥 Roles

| Role | Access |
|---|---|
| **Administrator** | Everything — users, staff, reports, activity logs, payment reversal, deleting expenses |
| **Receptionist** | Patients, treatments, installments, payments, expenses |
| **Dentist** | Read-only access to patients and treatments |

## 🏗️ Architecture

```
React (Vite) frontend  ──axios + JWT──▶  Express REST API  ──mssql──▶  SQL Server
  · React Router                          · auth middleware            · 10 tables
  · Protected routes by role              · role checks per route      · views, CTEs
  · React Bootstrap UI                    · activity logging           · window functions
                                                                       · stored procedure + trigger
```

```
DentaFlow/
├── frontend/          React + Vite app (pages, components, api, utils)
├── backend/           Express API
│   ├── app.js         Express app (routes + middleware), used by server and tests
│   ├── server.js      Connects to SQL Server, then starts the app
│   ├── tests/         59 API tests (node:test) with a fake database
│   ├── config/        SQL Server connection pool
│   ├── middleware/    authenticate / authorize / writeAccess
│   ├── routes/        auth, patients, treatments, installments, payments,
│   │                  expenses, staff, users, dashboard, reports, logs
│   └── utils/         activity logger
└── database/          T-SQL scripts (schema, seed data, advanced features)
```

## 🗄️ Database highlights

Tables: `Roles`, `Users`, `Staff`, `Patients`, `TreatmentTypes`, `Treatments`, `InstallmentSchedules`, `Payments`, `Expenses`, `ActivityLogs`.

`database/DentaFlow_Advanced_DB.sql` adds:
- **Views** — `vw_TreatmentPaymentSummary`, `vw_PatientOutstanding`, `vw_MonthlyCollection`, `vw_PatientTreatmentSummary`
- **CTEs** — patients with outstanding balances
- **Window functions** — running totals, month-over-month comparison with `LAG()`, ranking treatment types
- **Transactions** — `sp_RecordPayment` stored procedure
- **Indexes** with before/after execution-plan comparison
- **Backup & restore** scripts
- **Audit protection** — `trg_ActivityLogs_Protect` trigger

## 🔌 API overview

All routes except `/api/auth/login` need a `Bearer` token.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/login` · `POST /api/auth/logout` · `POST /api/auth/change-password` · `GET /api/auth/me` |
| Patients | `GET /api/patients` · `GET /api/patients/search` · `GET /api/patients/:id` · `GET /api/patients/:id/history` · `POST` · `PUT /:id` · `PATCH /:id/status` |
| Treatments | `GET /api/treatments` · `GET /options` · `GET /:id` · `POST` · `PUT /:id` |
| Installments | `GET /api/installments` · `GET /options` · `GET /:id` · `POST` · `PUT /:id` |
| Payments | `GET /api/payments` · `GET /:id` · `GET /:id/receipt` · `POST` · `PATCH /:id/reverse` *(admin)* |
| Expenses | `GET /api/expenses` · `GET /:id` · `POST` · `PUT /:id` · `DELETE /:id` *(admin)* |
| Staff / Users | `GET/POST/PUT/PATCH /api/staff` · `GET/POST/PUT/PATCH /api/users` · `GET /api/users/roles` |
| Dashboard / Reports | `GET /api/dashboard/summary` · `/financial` · `GET /api/reports/summary` · `/collections` · `/outstanding` · `/by-category` |
| Logs | `GET /api/logs` *(admin)* |

## 🚀 Getting started

### Prerequisites
- Node.js 20+
- SQL Server (Express is fine) with **Windows Authentication**, and SQL Server Management Studio
- The `msnodesqlv8` driver used here works on **Windows**

### 1. Database
1. Create a database named `DentalClinicDB`.
2. Run `database/SQLQuery4_backend.sql` — creates the tables, seed roles, treatment types and indexes.
3. Run `database/DentaFlow_Advanced_DB.sql` — views, procedures, trigger.
4. Create the first admin: run `node backend/createAdminHash.js` to get a bcrypt hash, then insert a row into `Users` with `RoleID` of *Administrator* and `IsActive = 1`.

### 2. Backend
```bash
cd backend
cp .env.example .env      # then fill in your values
npm install
npm run dev               # http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev               # http://localhost:5173
```

Log in with the admin account, then create Receptionist and Dentist users from **User Management**.

## 🧪 Automated API tests

**59 tests** check the backend's security and rules on every push and pull request (GitHub Actions). They run against the real Express app with a **fake database**, so they need no SQL Server and finish in about a second.

| Suite | Tests | What it proves |
|---|---|---|
| `auth.test.js` | 14 | Login works and returns the right role; wrong password, unknown email and deactivated accounts are rejected; tampered or expired tokens get 401; the password hash is never returned; new passwords are stored as bcrypt hashes |
| `rbac.test.js` | 25 | A full **role × endpoint matrix**: Dentists are read-only, Receptionists can't reach users, staff, reports, logs or payment reversal, and Administrators can. Blocked requests never touch the database |
| `validation.test.js` | 20 | Bad input gets 400 and never reaches the database (empty or too-long names, zero or negative amounts, invalid dates and emails, short passwords). Boundary values (100 vs 101 characters). Business rule: **the last active Administrator can't be deactivated** |

**How the fake database works:** `tests/helpers/setup.js` replaces `config/db.js` in Node's module cache before the app loads. Every route then talks to a fake pool that records each SQL query and returns whatever the test needs. This lets tests check *what* the API asked the database to do, for example "no `UPDATE` ran".

**Tests that catch real bugs:** I checked the suite by breaking the code on purpose (letting Dentists edit patients, letting Receptionists see users, allowing zero-amount payments). Each change turned the matching tests red.

```bash
cd backend
npm install
npm test          # Node's built-in test runner, no extra dependencies
```

## 🔒 Security notes
- Secrets live in `.env` files, which are git-ignored — only `.env.example` is committed.
- Passwords are hashed with bcrypt; plain-text passwords are never stored.
- Permissions are checked on the server, so hiding a menu item is not the only protection.

## 🛣️ Future improvements
- UI tests with Playwright and integration tests against a real test database
- Appointment scheduling and SMS/WhatsApp reminders for due installments
- Docker setup and SQL authentication so it runs on any OS
- Deploy a live demo

## 👩‍💻 Author

**Mariam Amtullah** — Software Engineering student
[GitHub](https://github.com/MARIAM-AMTULLAH) · [LinkedIn](https://www.linkedin.com/in/mariam-amtullah)
