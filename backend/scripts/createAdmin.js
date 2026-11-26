
require('dotenv').config();

const bcrypt = require('bcryptjs');
const db = require('../config/db');

const createAdmin = async () => {
    try {
        const username = process.env.ADMIN_USERNAME?.trim();
        const password = process.env.ADMIN_PASSWORD;

        // Validate environment variables
        if (!username || !password) {
            throw new Error(
                'Set ADMIN_USERNAME and ADMIN_PASSWORD in your .env file.'
            );
        }

        if (username.length < 3 || username.length > 50) {
            throw new Error(
                'Admin username must contain between 3 and 50 characters.'
            );
        }

        if (password.length < 8) {
            throw new Error(
                'Admin password must contain at least 8 characters.'
            );
        }

        // Check whether an administrator already exists
        const [admins] = await db.promise().execute(
            "SELECT UserID FROM users WHERE role = 'admin' LIMIT 1"
        );

        if (admins.length > 0) {
            console.log(
                'An administrator already exists. No account was created.'
            );
            return;
        }

        // Check whether the username is already registered
        const [existingUsers] = await db.promise().execute(
            'SELECT UserID FROM users WHERE Username = ?',
            [username]
        );

        if (existingUsers.length > 0) {
            throw new Error(
                'This username already exists. Choose another username.'
            );
        }

        // Encrypt password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create administrator
        await db.promise().execute(
            'INSERT INTO users (Username, Password, role) VALUES (?, ?, ?)',
            [username, hashedPassword, 'admin']
        );

        console.log('================================');
        console.log('ADMIN ACCOUNT CREATED SUCCESSFULLY');
        console.log('================================');
        console.log(`Username: ${username}`);
        console.log('Password: Stored securely as a hash.');
        console.log('You can now log in to BTSS.');
        console.log('================================');

    } catch (error) {
        console.error('Admin creation failed:', error.message);
        process.exitCode = 1;

    } finally {
        await db.promise().end();
    }
};

createAdmin();
