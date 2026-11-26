
const express = require('express');
const router = express.Router();

// Authentication and authorization
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');

// Import class controller functions
const {
    registerClass,
    getAllClasses,
    getClassById,
    updateClass,
    deleteClass
} = require('../controllers/classController');

// Protect all class routes
router.use(authMiddleware);

// Register a class (Admin only)
router.post(
    '/',
    authorizeRoles('admin'),
    registerClass
);

// Get all classes (Admin and Staff)
router.get(
    '/',
    authorizeRoles('admin', 'staff'),
    getAllClasses
);

// Get one class (Admin and Staff)
router.get(
    '/:id',
    authorizeRoles('admin', 'staff'),
    getClassById
);

// Update a class (Admin only)
router.put(
    '/:id',
    authorizeRoles('admin'),
    updateClass
);

// Delete a class (Admin only)
router.delete(
    '/:id',
    authorizeRoles('admin'),
    deleteClass
);

module.exports = router;
