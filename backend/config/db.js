
require("dotenv").config();

const sql = require("mssql/msnodesqlv8");

const config = {
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,

    options: {
        trustedConnection: true,
        trustServerCertificate: true
    },

    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

const poolPromise = new sql.ConnectionPool(config)
    .connect()
    .then(pool => {
        console.log("Connected Database:", pool.config.database);
        console.log("Connected Server:", pool.config.server);
        console.log("Connected to SQL Server successfully!");
        return pool;
    })
    
module.exports = {
    sql,
    poolPromise
};
