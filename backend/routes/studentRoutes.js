
const express = require('express');
const router = express.Router();

// Import authentication middleware
const authMiddleware = require('../middleware/authMiddleware');

// Import role authorization middleware
const authorizeRoles = require('../middleware/roleMiddleware');

// Import student controller functions
const {
    registerStudent,
    getAllStudents,
    getStudentById,
    updateStudent,
    deleteStudent
} = require('../controllers/studentController');

// =====================================
// PROTECT ALL STUDENT ROUTES
// =====================================

// Every student route requires login
router.use(authMiddleware);

// =====================================
// STUDENT ROUTES
// =====================================

// Register a new student (Admin only)
router.post(
    '/',
    authorizeRoles('admin'),
    registerStudent
);

// Get all students (Admin and Staff)
router.get(
    '/',
    authorizeRoles('admin', 'staff'),
    getAllStudents
);

// Get one student by ID (Admin and Staff)
router.get(
    '/:id',
    authorizeRoles('admin', 'staff'),
    getStudentById
);

// Update student information (Admin only)
router.put(
    '/:id',
    authorizeRoles('admin'),
    updateStudent
);

// Delete a student (Admin only)
router.delete(
    '/:id',
    authorizeRoles('admin'),
    deleteStudent
);

// Export routes
module.exports = router;
