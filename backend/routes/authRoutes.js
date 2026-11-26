
const express = require('express');
const router = express.Router();

const {
    registerUser,
    loginUser,
    createAdmin
} = require('../controllers/authController');

const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');

// =====================================
// PUBLIC ROUTES
// =====================================

// Login
router.post('/login', loginUser);

// First administrator setup.
// The controller must reject registration
// once an administrator already exists.
router.post('/register-admin', createAdmin);

// =====================================
// PROTECTED ROUTES
// =====================================

// All routes below require authentication
router.use(authMiddleware);

// Only administrators can register users
router.post(
    '/register',
    authorizeRoles('admin'),
    registerUser
);

// Only administrators can create additional administrators
router.post(
    '/create-admin',
    authorizeRoles('admin'),
    createAdmin
);

module.exports = router;
