require("dotenv").config();

const app = require("./app");
const { poolPromise } = require("./config/db");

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
