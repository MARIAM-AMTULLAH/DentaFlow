const express = require("express");
const bcrypt = require("bcryptjs");
const router = express.Router();

const { sql, poolPromise } = require("../config/db");

// GET all users
router.get("/", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                u.UserID,
                u.RoleID,
                u.FullName,
                u.Email,
                u.IsActive,
                u.CreatedAt,
                r.RoleName
            FROM dbo.Users u
            INNER JOIN dbo.Roles r
                ON u.RoleID = r.RoleID
            ORDER BY u.UserID DESC
        `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Get users error:", error);
        res.status(500).json({ message: "Failed to fetch users." });
    }
});


// GET available roles
router.get("/roles", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT RoleID, RoleName, Description
            FROM dbo.Roles
            ORDER BY RoleID
        `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Get roles error:", error);
        res.status(500).json({ message: "Failed to fetch roles." });
    }
});


// GET one user
router.get("/:id", async (req, res) => {
    try {
        const userID = Number(req.params.id);

        if (!Number.isInteger(userID) || userID <= 0) {
            return res.status(400).json({ message: "Invalid user ID." });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("UserID", sql.Int, userID)
            .query(`
                SELECT
                    u.UserID,
                    u.RoleID,
                    u.FullName,
                    u.Email,
                    u.IsActive,
                    u.CreatedAt,
                    r.RoleName
                FROM dbo.Users u
                INNER JOIN dbo.Roles r
                    ON u.RoleID = r.RoleID
                WHERE u.UserID = @UserID
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json(result.recordset[0]);
    } catch (error) {
        console.error("USER FETCH ERROR:", error);
        res.status(500).json({ message: "Failed to fetch user.",
        error: error.message
         });
    }
});


// CREATE user
router.post("/", async (req, res) => {
    try {
        const { FullName, Email, Password, RoleID } = req.body;

        if (!FullName || !Email || !Password || !RoleID) {
            return res.status(400).json({
                message: "Full name, email, password and role are required."
            });
        }

        const name = FullName.trim();
        const email = Email.trim().toLowerCase();
        const roleID = Number(RoleID);

        if (name.length > 100) {
            return res.status(400).json({
                message: "Full name cannot exceed 100 characters."
            });
        }

        if (email.length > 150 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        if (Password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters."
            });
        }

        if (!Number.isInteger(roleID) || roleID <= 0) {
            return res.status(400).json({ message: "Invalid role." });
        }

        const pool = await poolPromise;

        const role = await pool.request()
            .input("RoleID", sql.Int, roleID)
            .query(`
                SELECT RoleID
                FROM dbo.Roles
                WHERE RoleID = @RoleID
            `);

        if (role.recordset.length === 0) {
            return res.status(400).json({ message: "Selected role does not exist." });
        }

        const passwordHash = await bcrypt.hash(Password, 10);

        const result = await pool.request()
            .input("RoleID", sql.Int, roleID)
            .input("FullName", sql.VarChar(100), name)
            .input("Email", sql.VarChar(150), email)
            .input("PasswordHash", sql.VarChar(255), passwordHash)
            .query(`
                INSERT INTO dbo.Users
                    (RoleID, FullName, Email, PasswordHash, IsActive)
                OUTPUT
                    INSERTED.UserID,
                    INSERTED.RoleID,
                    INSERTED.FullName,
                    INSERTED.Email,
                    INSERTED.IsActive,
                    INSERTED.CreatedAt
                VALUES
                    (@RoleID, @FullName, @Email, @PasswordHash, 1)
            `);

        res.status(201).json({
            message: "User created successfully.",
            user: result.recordset[0]
        });

    } catch (error) {
        if (error.number === 2627 || error.number === 2601) {
            return res.status(409).json({
                message: "This email address is already registered."
            });
        }

        console.error("Create user error:", error);
        res.status(500).json({ message: "Failed to create user." });
    }
});


// UPDATE user details
router.put("/:id", async (req, res) => {
    try {
        const userID = Number(req.params.id);
        const { FullName, Email, RoleID, Password } = req.body;

        if (!Number.isInteger(userID) || userID <= 0) {
            return res.status(400).json({ message: "Invalid user ID." });
        }

        if (!FullName || !Email || !RoleID) {
            return res.status(400).json({
                message: "Full name, email and role are required."
            });
        }

        const name = FullName.trim();
        const email = Email.trim().toLowerCase();
        const roleID = Number(RoleID);

        if (name.length > 100) {
            return res.status(400).json({
                message: "Full name cannot exceed 100 characters."
            });
        }

        if (email.length > 150 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        if (!Number.isInteger(roleID) || roleID <= 0) {
            return res.status(400).json({ message: "Invalid role." });
        }

        if (Password && Password.length < 8) {
            return res.status(400).json({
                message: "New password must contain at least 8 characters."
            });
        }

        const pool = await poolPromise;

        const role = await pool.request()
            .input("RoleID", sql.Int, roleID)
            .query("SELECT RoleID FROM dbo.Roles WHERE RoleID = @RoleID");

        if (role.recordset.length === 0) {
            return res.status(400).json({ message: "Selected role does not exist." });
        }

        const existing = await pool.request()
            .input("UserID", sql.Int, userID)
            .query("SELECT UserID FROM dbo.Users WHERE UserID = @UserID");

        if (existing.recordset.length === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        const request = pool.request()
            .input("UserID", sql.Int, userID)
            .input("RoleID", sql.Int, roleID)
            .input("FullName", sql.VarChar(100), name)
            .input("Email", sql.VarChar(150), email);

        let query = `
            UPDATE dbo.Users
            SET
                RoleID = @RoleID,
                FullName = @FullName,
                Email = @Email
        `;

        if (Password) {
            const passwordHash = await bcrypt.hash(Password, 10);
            request.input("PasswordHash", sql.VarChar(255), passwordHash);
            query += `, PasswordHash = @PasswordHash`;
        }

        query += ` WHERE UserID = @UserID`;

        await request.query(query);

        res.json({ message: "User updated successfully." });

    } catch (error) {
        if (error.number === 2627 || error.number === 2601) {
            return res.status(409).json({
                message: "This email address is already registered."
            });
        }

        console.error("Update user error:", error);
        res.status(500).json({ message: "Failed to update user." });
    }
});


// ACTIVATE / DEACTIVATE user
router.patch("/:id/status", async (req, res) => {
    try {
        const userID = Number(req.params.id);
        const { isActive } = req.body;

        if (!Number.isInteger(userID) || userID <= 0) {
            return res.status(400).json({ message: "Invalid user ID." });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                message: "isActive must be true or false."
            });
        }

        const pool = await poolPromise;

        const userResult = await pool.request()
            .input("UserID", sql.Int, userID)
            .query(`
                SELECT UserID, RoleID, IsActive
                FROM dbo.Users
                WHERE UserID = @UserID
            `);

        if (userResult.recordset.length === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        const user = userResult.recordset[0];

        // Prevent deactivating the last active Administrator.
        if (!isActive && user.RoleID === 1 && user.IsActive) {
            const admins = await pool.request().query(`
                SELECT COUNT(*) AS ActiveAdminCount
                FROM dbo.Users
                WHERE RoleID = 1 AND IsActive = 1
            `);

            if (admins.recordset[0].ActiveAdminCount <= 1) {
                return res.status(400).json({
                    message: "You cannot deactivate the last active Administrator."
                });
            }
        }

        await pool.request()
            .input("UserID", sql.Int, userID)
            .input("IsActive", sql.Bit, isActive)
            .query(`
                UPDATE dbo.Users
                SET IsActive = @IsActive
                WHERE UserID = @UserID
            `);

        res.json({
            message: `User ${isActive ? "activated" : "deactivated"} successfully.`
        });

    } catch (error) {
        console.error("Change user status error:", error);
        res.status(500).json({ message: "Failed to update user status." });
    }
});

module.exports = router;