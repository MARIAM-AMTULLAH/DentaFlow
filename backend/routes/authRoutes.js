const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const router = express.Router();

const { sql, poolPromise } = require("../config/db");
const { authenticate, JWT_SECRET } = require("../middleware/auth");
const logActivity = require("../utils/logActivity");

// Finds the user + role name. Works whether the Roles column is
// [Role Name] (with space) or RoleName (without space).
async function findUser(pool, email) {
    const run = (roleCol) => pool.request()
        .input("Email", sql.VarChar(150), email)
        .query(`
            SELECT u.UserID, u.FullName, u.Email, u.PasswordHash,
                   u.IsActive, u.RoleID, r.${roleCol} AS RoleName
            FROM dbo.Users u
            INNER JOIN dbo.Roles r ON u.RoleID = r.RoleID
            WHERE u.Email = @Email
        `);

    try {
        return (await run("RoleName")).recordset[0];
    } catch (err) {
        return (await run("[Role Name]")).recordset[0];
    }
}

// POST /api/auth/login
router.post("/login", async (req, res) => {
    try {
        const { Email, Password } = req.body || {};

        if (!Email?.trim() || !Password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const pool = await poolPromise;
        const user = await findUser(pool, Email.trim());

        let valid = false;
        if (user) {
            try {
                valid = await bcrypt.compare(Password, String(user.PasswordHash || "").trim());
            } catch (e) {
                valid = false;   // malformed hash in the database
            }
        }

        if (!valid) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        if (!user.IsActive) {
            return res.status(403).json({ message: "This account is deactivated." });
        }

        const payload = {
            id: user.UserID,
            name: user.FullName,
            email: user.Email,
            role: user.RoleName
        };

        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });

        await logActivity(user.UserID, "Login", "Users", user.UserID, `${user.FullName} logged in`);

        res.json({ token, user: payload });
    } catch (error) {
        console.error("LOGIN ERROR:", error);
        res.status(500).json({
            message: "Unable to log in right now.",
            detail: error.originalError?.info?.message || error.message
        });
    }
});

// POST /api/auth/logout
router.post("/logout", authenticate, async (req, res) => {
    await logActivity(req.user.id, "Logout", "Users", req.user.id, `${req.user.name} logged out`);
    res.json({ message: "Logged out." });
});

// POST /api/auth/change-password
router.post("/change-password", authenticate, async (req, res) => {
    try {
        const { CurrentPassword, NewPassword } = req.body || {};

        if (!CurrentPassword || !NewPassword) {
            return res.status(400).json({ message: "Current and new password are required." });
        }
        if (NewPassword.length < 8) {
            return res.status(400).json({ message: "New password must contain at least 8 characters." });
        }

        const pool = await poolPromise;
        const result = await pool.request()
            .input("id", sql.Int, req.user.id)
            .query("SELECT PasswordHash FROM dbo.Users WHERE UserID = @id");

        const row = result.recordset[0];
        const ok = row && await bcrypt.compare(CurrentPassword, String(row.PasswordHash).trim());

        if (!ok) {
            return res.status(400).json({ message: "Current password is incorrect." });
        }

        const hash = await bcrypt.hash(NewPassword, 10);
        await pool.request()
            .input("id", sql.Int, req.user.id)
            .input("hash", sql.VarChar(255), hash)
            .query("UPDATE dbo.Users SET PasswordHash = @hash WHERE UserID = @id");

        await logActivity(req.user.id, "Password Changed", "Users", req.user.id, `${req.user.name} changed their password`);

        res.json({ message: "Password changed successfully." });
    } catch (error) {
        console.error("Change password error:", error);
        res.status(500).json({ message: "Unable to change password." });
    }
});

// GET /api/auth/me
router.get("/me", authenticate, (req, res) => {
    res.json({ user: req.user });
});

module.exports = router;
