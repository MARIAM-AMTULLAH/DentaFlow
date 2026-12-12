// app.js
// Builds the Express app (middleware + routes) without starting the server,
// so the API can be tested without opening a port or connecting to SQL Server.
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const patientRoutes = require("./routes/patientRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const treatmentRoutes = require("./routes/treatmentRoutes");
const installmentRoutes = require("./routes/installmentRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const userRoutes = require("./routes/userRoutes");
const staffRoutes = require("./routes/staffRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const reportRoutes = require("./routes/reportRoutes");
const logRoutes = require("./routes/logRoutes");
const { authenticate, authorize, writeAccess } = require("./middleware/auth");

const app = express();

app.use(cors());
app.use(express.json());

// Basic test route
app.get("/", (req, res) => {
    res.send("DentaFlow Backend is Running!");
});

// Public routes
app.use("/api/auth", authRoutes);

// Everything below requires a valid login token
app.use("/api", authenticate);

const ADMIN = "Administrator";
const RECEPTION = "Receptionist";

// Role based access control (enforced at API level)
app.use("/api/patients", writeAccess(ADMIN, RECEPTION), patientRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/treatments", writeAccess(ADMIN, RECEPTION), treatmentRoutes);
app.use("/api/installments", authorize(ADMIN, RECEPTION), installmentRoutes);
app.use("/api/payments", authorize(ADMIN, RECEPTION), paymentRoutes);
app.use("/api/expenses", authorize(ADMIN, RECEPTION), expenseRoutes);
app.use("/api/users", authorize(ADMIN), userRoutes);
app.use("/api/staff", authorize(ADMIN), staffRoutes);
app.use("/api/reports", authorize(ADMIN), reportRoutes);
app.use("/api/logs", authorize(ADMIN), logRoutes);

module.exports = app;
