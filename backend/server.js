
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const treatmentRoutes = require("./routes/treatmentRoutes");
const { poolPromise } = require("./config/db");
const installmentRoutes = require("./routes/installmentRoutes");
const paymentRoutes = require("./routes/paymentRoutes");  
const userRoutes = require("./routes/userRoutes");  
const staffRoutes = require("./routes/staffRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const authRoutes = require("./routes/authRoutes");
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
app.use("/api/patients", writeAccess(ADMIN, RECEPTION), require("./routes/patientRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/treatments", writeAccess(ADMIN, RECEPTION), treatmentRoutes);
app.use("/api/installments", authorize(ADMIN, RECEPTION), installmentRoutes);
app.use("/api/payments", authorize(ADMIN, RECEPTION), paymentRoutes);
app.use("/api/expenses", authorize(ADMIN, RECEPTION), expenseRoutes);
app.use("/api/users", authorize(ADMIN), userRoutes);
app.use("/api/staff", authorize(ADMIN), staffRoutes);
app.use("/api/reports", authorize(ADMIN), reportRoutes);
app.use("/api/logs", authorize(ADMIN), logRoutes);

// Start server only after database connection
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await poolPromise;

        app.listen(PORT, () => {
            console.log(`DentaFlow server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
