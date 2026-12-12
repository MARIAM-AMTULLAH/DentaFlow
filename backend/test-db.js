const { poolPromise } = require("./config/db");

async function testDatabase() {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                DB_NAME() AS DatabaseName,
                GETDATE() AS CurrentDateTime
        `);

        console.log("Database test successful!");
        console.log(result.recordset);

        await pool.close();

    } catch (error) {
        console.error("Database test failed:", error.message);
    }
}

testDatabase();