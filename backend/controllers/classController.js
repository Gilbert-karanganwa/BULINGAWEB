
const db = require('../config/db');

// =====================================
// REGISTER NEW CLASS
// =====================================

const registerClass = async (req, res) => {
    try {
        const { ClassName, Level, Department, ClassTeacherID } = req.body;

        if (!ClassName || !ClassName.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Class name is required.'
            });
        }

        // Check duplicate class name
        const [existing] = await db.promise().execute(
            'SELECT classID FROM classes WHERE LOWER(ClassName) = LOWER(?)',
            [ClassName.trim()]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'This class already exists.'
            });
        }

        // Validate assigned teacher
        if (ClassTeacherID) {
            const [teacher] = await db.promise().execute(
                'SELECT teacherID FROM teachers WHERE teacherID = ?',
                [ClassTeacherID]
            );

            if (teacher.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Selected teacher does not exist.'
                });
            }
        }

        const [result] = await db.promise().execute(
            `INSERT INTO classes
            (ClassName, Level, Department, ClassTeacherID)
            VALUES (?, ?, ?, ?)`,
            [
                ClassName.trim(),
                Level || null,
                Department || null,
                ClassTeacherID || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Class registered successfully.',
            classID: result.insertId
        });

    } catch (error) {
        console.error('Register class error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to register class.'
        });
    }
};

// =====================================
// GET ALL CLASSES
// =====================================

const getAllClasses = async (req, res) => {
    try {
        const [classes] = await db.promise().execute(`
            SELECT
                c.classID,
                c.ClassName,
                c.Level,
                c.Department,
                c.ClassTeacherID,
                c.created_at,
                t.FirstName AS TeacherFirstName,
                t.LastName AS TeacherLastName,
                COUNT(s.studentID) AS StudentCount
            FROM classes c
            LEFT JOIN teachers t
                ON c.ClassTeacherID = t.teacherID
            LEFT JOIN students s
                ON s.ClassID = c.classID
            GROUP BY
                c.classID,
                c.ClassName,
                c.Level,
                c.Department,
                c.ClassTeacherID,
                c.created_at,
                t.FirstName,
                t.LastName
            ORDER BY c.classID DESC
        `);

        return res.status(200).json(classes);

    } catch (error) {
        console.error('Get classes error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve classes.'
        });
    }
};

// =====================================
// GET CLASS BY ID
// =====================================

const getClassById = async (req, res) => {
    try {
        const classID = Number(req.params.id);

        if (!Number.isInteger(classID) || classID <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid class ID.'
            });
        }

        const [classes] = await db.promise().execute(`
            SELECT
                c.classID,
                c.ClassName,
                c.Level,
                c.Department,
                c.ClassTeacherID,
                c.created_at,
                t.FirstName AS TeacherFirstName,
                t.LastName AS TeacherLastName,
                COUNT(s.studentID) AS StudentCount
            FROM classes c
            LEFT JOIN teachers t
                ON c.ClassTeacherID = t.teacherID
            LEFT JOIN students s
                ON s.ClassID = c.classID
            WHERE c.classID = ?
            GROUP BY
                c.classID,
                c.ClassName,
                c.Level,
                c.Department,
                c.ClassTeacherID,
                c.created_at,
                t.FirstName,
                t.LastName
        `, [classID]);

        if (classes.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Class not found.'
            });
        }

        return res.status(200).json(classes[0]);

    } catch (error) {
        console.error('Get class error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve class.'
        });
    }
};

// =====================================
// UPDATE CLASS
// =====================================

const updateClass = async (req, res) => {
    try {
        const classID = Number(req.params.id);

        if (!Number.isInteger(classID) || classID <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid class ID.'
            });
        }

        const { ClassName, Level, Department, ClassTeacherID } = req.body;

        const fields = [];
        const values = [];

        if (ClassName !== undefined) {
            if (typeof ClassName !== 'string' || !ClassName.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Class name cannot be empty.'
                });
            }

            const [duplicate] = await db.promise().execute(
                `SELECT classID FROM classes
                 WHERE LOWER(ClassName) = LOWER(?)
                 AND classID != ?`,
                [ClassName.trim(), classID]
            );

            if (duplicate.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Another class already uses this name.'
                });
            }

            fields.push('ClassName = ?');
            values.push(ClassName.trim());
        }

        if (Level !== undefined) {
            fields.push('Level = ?');
            values.push(Level || null);
        }

        if (Department !== undefined) {
            fields.push('Department = ?');
            values.push(Department || null);
        }

        if (ClassTeacherID !== undefined) {
            if (ClassTeacherID !== null && ClassTeacherID !== '') {
                const [teacher] = await db.promise().execute(
                    'SELECT teacherID FROM teachers WHERE teacherID = ?',
                    [ClassTeacherID]
                );

                if (teacher.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'Selected teacher does not exist.'
                    });
                }
            }

            fields.push('ClassTeacherID = ?');
            values.push(ClassTeacherID || null);
        }

        if (fields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No class information provided.'
            });
        }

        values.push(classID);

        const [result] = await db.promise().execute(
            `UPDATE classes SET ${fields.join(', ')}
             WHERE classID = ?`,
            values
        );

        if (result.affectedRows === 0) {
            const [existing] = await db.promise().execute(
                'SELECT classID FROM classes WHERE classID = ?',
                [classID]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Class not found.'
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Class updated successfully.'
        });

    } catch (error) {
        console.error('Update class error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to update class.'
        });
    }
};

// =====================================
// DELETE CLASS
// =====================================

const deleteClass = async (req, res) => {
    try {
        const classID = Number(req.params.id);

        if (!Number.isInteger(classID) || classID <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid class ID.'
            });
        }

        // Check students using ClassID
        const [students] = await db.promise().execute(
            'SELECT studentID FROM students WHERE ClassID = ? LIMIT 1',
            [classID]
        );

        if (students.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Cannot delete this class because students are assigned to it.'
            });
        }

        const [result] = await db.promise().execute(
            'DELETE FROM classes WHERE classID = ?',
            [classID]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Class not found.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Class deleted successfully.'
        });

    } catch (error) {
        console.error('Delete class error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to delete class.'
        });
    }
};

// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    registerClass,
    getAllClasses,
    getClassById,
    updateClass,
    deleteClass
};
