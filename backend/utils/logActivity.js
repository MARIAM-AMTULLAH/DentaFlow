const { sql, poolPromise } = require("../config/db");

// Writes an audit entry. Never throws, so logging can never break a request.
async function logActivity(userId, action, entityName = null, entityId = null, details = null) {
    try {
        const pool = await poolPromise;
        await pool.request()
            .input("UserID", sql.Int, userId || null)
            .input("Action", sql.VarChar(100), action)
            .input("EntityName", sql.VarChar(100), entityName)
            .input("EntityID", sql.Int, entityId || null)
            .input("Details", sql.VarChar(500), details ? String(details).slice(0, 500) : null)
            .query(`
                INSERT INTO dbo.ActivityLogs (UserID, Action, EntityName, EntityID, Details)
                VALUES (@UserID, @Action, @EntityName, @EntityID, @Details)
            `);
    } catch (error) {
        console.error("Activity log error:", error.message);
    }
}

module.exports = logActivity;
