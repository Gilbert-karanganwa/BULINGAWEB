
require('dotenv').config();

const mysql = require('mysql2');

// Create MySQL connection pool
const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'btss_db',
    port: Number(process.env.DB_PORT) || 3306,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test database connection
db.getConnection((err, connection) => {
    if (err) {
        console.error('MySQL Database Connection Failed!');
        console.error(err.message);
        return;
    }

    console.log('MySQL Database Connected Successfully!');

    connection.release();
});

// Export database connection pool
module.exports = db;
