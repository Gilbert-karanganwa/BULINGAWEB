
const express = require('express');
const router = express.Router();

// Authentication and authorization
const authMiddleware = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');

// Teacher controller functions
const {
    registerTeacher,
    getAllTeachers,
    getTeacherById,
    updateTeacher,
    deleteTeacher
} = require('../controllers/teacherController');

// Protect all teacher routes
router.use(authMiddleware);

// Register teacher (Admin only)
router.post(
    '/',
    authorizeRoles('admin'),
    registerTeacher
);

// View all teachers (Admin and Staff)
router.get(
    '/',
    authorizeRoles('admin', 'staff'),
    getAllTeachers
);

// View one teacher (Admin and Staff)
router.get(
    '/:id',
    authorizeRoles('admin', 'staff'),
    getTeacherById
);

// Update teacher (Admin only)
router.put(
    '/:id',
    authorizeRoles('admin'),
    updateTeacher
);

// Delete teacher (Admin only)
router.delete(
    '/:id',
    authorizeRoles('admin'),
    deleteTeacher
);

module.exports = router;
