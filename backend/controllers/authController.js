
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const ALLOWED_ROLES = ['admin', 'staff'];

// =====================================
// REGISTER NEW USER
// This function must be protected by
// admin authorization in authRoutes.js.
// =====================================

const registerUser = async (req, res) => {
    try {
        const { Username, Password, role } = req.body;

        if (!Username || !Password || !role) {
            return res.status(400).json({
                success: false,
                message: 'Username, password and role are required.'
            });
        }

        const username = Username.trim();

        if (username.length < 3 || username.length > 50) {
            return res.status(400).json({
                success: false,
                message: 'Username must contain 3 to 50 characters.'
            });
        }

        if (typeof Password !== 'string' || Password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 8 characters.'
            });
        }

        if (!ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user role.'
            });
        }

        const hashedPassword = await bcrypt.hash(Password, 12);

        const [result] = await db.promise().execute(
            `INSERT INTO users (Username, Password, role)
             VALUES (?, ?, ?)`,
            [username, hashedPassword, role]
        );

        return res.status(201).json({
            success: true,
            message: 'User registered successfully.',
            user: {
                UserID: result.insertId,
                Username: username,
                role
            }
        });

    } catch (error) {
        console.error('Registration error:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Username already exists.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to register user.'
        });
    }
};

// =====================================
// USER LOGIN
// =====================================

const loginUser = async (req, res) => {
    try {
        const { Username, Password } = req.body;

        if (!Username || !Password) {
            return res.status(400).json({
                success: false,
                message: 'Username and password are required.'
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                message: 'Authentication service is not configured.'
            });
        }

        const [users] = await db.promise().execute(
            `SELECT UserID, Username, Password, role
             FROM users
             WHERE Username = ?`,
            [Username.trim()]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username or password.'
            });
        }

        const user = users[0];

        const isMatch = await bcrypt.compare(
            Password,
            user.Password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username or password.'
            });
        }

        const token = jwt.sign(
            {
                UserID: user.UserID,
                Username: user.Username,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1h'
            }
        );

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            token,
            user: {
                UserID: user.UserID,
                Username: user.Username,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Login error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Login failed. Please try again.'
        });
    }
};

// =====================================
// FIRST ADMINISTRATOR REGISTRATION
// Public registration is allowed only
// when no administrator exists.
// =====================================

const createAdmin = async (req, res) => {
    try {
        const { Username, Password } = req.body;

        if (!Username || !Password) {
            return res.status(400).json({
                success: false,
                message: 'Username and password are required.'
            });
        }

        if (typeof Username !== 'string' || typeof Password !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Invalid registration information.'
            });
        }

        const username = Username.trim();

        if (username.length < 3 || username.length > 50) {
            return res.status(400).json({
                success: false,
                message: 'Username must contain 3 to 50 characters.'
            });
        }

        if (Password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 8 characters.'
            });
        }

        // Check whether an administrator already exists
        const [admins] = await db.promise().execute(
            `SELECT UserID
             FROM users
             WHERE role = 'admin'
             LIMIT 1`
        );

        if (admins.length > 0) {
            return res.status(403).json({
                success: false,
                message: 'Administrator registration is closed. An administrator account already exists.'
            });
        }

        // Check whether username is already taken
        const [existingUsers] = await db.promise().execute(
            `SELECT UserID
             FROM users
             WHERE Username = ?
             LIMIT 1`,
            [username]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Username already exists.'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(Password, 12);

        // Always assign admin role on the server
        const [result] = await db.promise().execute(
            `INSERT INTO users (Username, Password, role)
             VALUES (?, ?, 'admin')`,
            [username, hashedPassword]
        );

        return res.status(201).json({
            success: true,
            message: 'Administrator created successfully. You can now sign in.',
            user: {
                UserID: result.insertId,
                Username: username,
                role: 'admin'
            }
        });

    } catch (error) {
        console.error('Admin creation error:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Username already exists.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to create administrator.'
        });
    }
};

// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    registerUser,
    loginUser,
    createAdmin
};
