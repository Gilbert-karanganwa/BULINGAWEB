
const authorizeRoles = (...allowedRoles) => {

    return (req, res, next) => {

        // Check if user is authenticated
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Please login first.'
            });
        }

        // Get logged-in user's role
        const userRole = req.user.role;

        // Check whether the user's role is allowed
        if (!allowedRoles.includes(userRole)) {
            return res.status(403).json({
                success: false,
                message: 'Access forbidden. You do not have permission to perform this action.'
            });
        }

        // Allow authorized user to continue
        next();
    };
};

// Export role middleware
module.exports = authorizeRoles;
