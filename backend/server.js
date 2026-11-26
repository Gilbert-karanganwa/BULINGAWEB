
// Load environment variables
require('dotenv').config();

const express = require('express');
const cors = require('cors');

// Import database connection
const db = require('./config/db');

// Import API routes
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const classRoutes = require('./routes/classRoutes');
// Initialize Express application
const app = express();

// ================================
// MIDDLEWARE CONFIGURATION
// ================================

// Enable Cross-Origin Resource Sharing
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173'
}));

// Allow JSON data from frontend
app.use(express.json());

// Allow URL-encoded data
app.use(express.urlencoded({ extended: true }));

// ================================
// API ROUTES
// ================================

// Welcome route
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to Bulinga TSS Student Management System API',
        version: '1.0.0'
    });
});

// API health check
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'BTSS API is running successfully'
    });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Student management routes
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/classes', classRoutes);
// ================================
// ERROR HANDLING
// ================================

// Handle undefined routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found'
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Server Error:', err.message);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error'
    });
});

// ================================
// START SERVER
// ================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log('====================================');
    console.log('BULINGA TSS MANAGEMENT SYSTEM');
    console.log('====================================');
    console.log(`Server running on port ${PORT}`);
    console.log(`API URL: http://localhost:${PORT}`);
    console.log(`Health: http://localhost:${PORT}/api/health`);
    console.log('====================================');
});
