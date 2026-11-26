
const db = require('../config/db');

const STUDENT_FIELDS = [
    'FirstName',
    'LastName',
    'Gender',
    'DateOfBirth',
    'PhoneNumber',
    'email'
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Find a registered class using its ID or name.
const findClass = async ({ ClassID, Class }) => {
    if (ClassID !== undefined && ClassID !== null && ClassID !== '') {
        const id = Number(ClassID);

        if (!Number.isInteger(id) || id <= 0) {
            return null;
        }

        const [classes] = await db.promise().execute(
            'SELECT classID, ClassName FROM classes WHERE classID = ?',
            [id]
        );

        return classes[0] || null;
    }

    if (typeof Class === 'string' && Class.trim()) {
        const [classes] = await db.promise().execute(
            `SELECT classID, ClassName
             FROM classes
             WHERE LOWER(TRIM(ClassName)) = LOWER(TRIM(?))`,
            [Class.trim()]
        );

        return classes[0] || null;
    }

    return null;
};

// Shared query: student + class + assigned class teacher.
const STUDENT_SELECT = `
    SELECT
        s.studentID,
        s.FirstName,
        s.LastName,
        s.Gender,
        s.DateOfBirth,
        s.ClassID,
        COALESCE(c.ClassName, s.\`Class\`) AS Class,
        c.ClassName,
        c.Level,
        c.Department,
        c.ClassTeacherID,
        t.FirstName AS TeacherFirstName,
        t.LastName AS TeacherLastName,
        t.email AS TeacherEmail,
        t.PhoneNumber AS TeacherPhone,
        s.PhoneNumber,
        s.email,
        s.created_at
    FROM students s
    LEFT JOIN classes c ON s.ClassID = c.classID
    LEFT JOIN teachers t ON c.ClassTeacherID = t.teacherID
`;

// =====================================
// REGISTER NEW STUDENT
// =====================================

const registerStudent = async (req, res) => {
    try {
        const {
            FirstName,
            LastName,
            Gender,
            DateOfBirth,
            ClassID,
            Class,
            PhoneNumber,
            email
        } = req.body;

        if (
            typeof FirstName !== 'string' ||
            typeof LastName !== 'string' ||
            !FirstName.trim() ||
            !LastName.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name are required.'
            });
        }

        const firstName = FirstName.trim();
        const lastName = LastName.trim();

        if (firstName.length > 100 || lastName.length > 100) {
            return res.status(400).json({
                success: false,
                message: 'Names cannot exceed 100 characters.'
            });
        }

        if (email && !EMAIL_REGEX.test(email.trim())) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address.'
            });
        }

        // A student must belong to an existing registered class.
        const selectedClass = await findClass({ ClassID, Class });

        if (!selectedClass) {
            return res.status(400).json({
                success: false,
                message: 'Please select a valid registered class.'
            });
        }

        const sql = `
            INSERT INTO students (
                FirstName,
                LastName,
                Gender,
                DateOfBirth,
                ClassID,
                \`Class\`,
                PhoneNumber,
                email
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            firstName,
            lastName,
            Gender || null,
            DateOfBirth || null,
            selectedClass.classID,
            selectedClass.ClassName,
            PhoneNumber || null,
            email ? email.trim() : null
        ];

        const [result] = await db.promise().execute(sql, values);

        return res.status(201).json({
            success: true,
            message: 'Student registered successfully.',
            studentID: result.insertId,
            ClassID: selectedClass.classID,
            Class: selectedClass.ClassName
        });

    } catch (error) {
        console.error('Student registration error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to register student.'
        });
    }
};

// =====================================
// GET ALL STUDENTS
// =====================================

const getAllStudents = async (req, res) => {
    try {
        const search = (req.query.search || '').trim();

        let sql = STUDENT_SELECT;
        const values = [];

        if (search) {
            sql += `
                WHERE CAST(s.studentID AS CHAR) LIKE ?
                OR s.FirstName LIKE ?
                OR s.LastName LIKE ?
                OR s.Gender LIKE ?
                OR c.ClassName LIKE ?
                OR s.\`Class\` LIKE ?
                OR s.PhoneNumber LIKE ?
                OR s.email LIKE ?
                OR t.FirstName LIKE ?
                OR t.LastName LIKE ?
            `;

            const keyword = `%${search}%`;
            values.push(...Array(10).fill(keyword));
        }

        sql += ' ORDER BY s.studentID DESC';

        const [students] = await db.promise().execute(sql, values);

        return res.status(200).json(students);

    } catch (error) {
        console.error('Get students error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve students.'
        });
    }
};

// =====================================
// GET STUDENT BY ID
// =====================================

const getStudentById = async (req, res) => {
    try {
        const studentID = Number(req.params.id);

        if (!Number.isInteger(studentID) || studentID <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid student ID.'
            });
        }

        const [students] = await db.promise().execute(
            `${STUDENT_SELECT} WHERE s.studentID = ?`,
            [studentID]
        );

        if (students.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Student not found.'
            });
        }

        return res.status(200).json(students[0]);

    } catch (error) {
        console.error('Get student error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve student.'
        });
    }
};

// =====================================
// UPDATE STUDENT
// =====================================

const updateStudent = async (req, res) => {
    try {
        const studentID = Number(req.params.id);

        if (!Number.isInteger(studentID) || studentID <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid student ID.'
            });
        }

        const fields = STUDENT_FIELDS.filter(field =>
            Object.prototype.hasOwnProperty.call(req.body, field)
        );

        const hasClassID = Object.prototype.hasOwnProperty.call(
            req.body,
            'ClassID'
        );

        const hasClassName = Object.prototype.hasOwnProperty.call(
            req.body,
            'Class'
        );

        if (fields.length === 0 && !hasClassID && !hasClassName) {
            return res.status(400).json({
                success: false,
                message: 'No student information was provided.'
            });
        }

        if (
            ('FirstName' in req.body &&
                (typeof req.body.FirstName !== 'string' ||
                    !req.body.FirstName.trim())) ||
            ('LastName' in req.body &&
                (typeof req.body.LastName !== 'string' ||
                    !req.body.LastName.trim()))
        ) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name cannot be empty.'
            });
        }

        if (
            ('FirstName' in req.body && req.body.FirstName.length > 100) ||
            ('LastName' in req.body && req.body.LastName.length > 100)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Names cannot exceed 100 characters.'
            });
        }

        if (
            req.body.email &&
            !EMAIL_REGEX.test(req.body.email.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address.'
            });
        }

        // Confirm that the student exists.
        const [existing] = await db.promise().execute(
            'SELECT studentID FROM students WHERE studentID = ?',
            [studentID]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Student not found.'
            });
        }

        const updates = [];
        const values = [];

        for (const field of fields) {
            const value = req.body[field];

            updates.push(`\`${field}\` = ?`);
            values.push(
                typeof value === 'string'
                    ? value.trim() || null
                    : value ?? null
            );
        }

        // Support both the new ClassID and older Class name payloads.
        if (hasClassID || hasClassName) {
            const selectedClass = await findClass({
                ClassID: hasClassID ? req.body.ClassID : undefined,
                Class: hasClassName ? req.body.Class : undefined
            });

            if (!selectedClass) {
                return res.status(400).json({
                    success: false,
                    message: 'Please select a valid registered class.'
                });
            }

            updates.push('ClassID = ?', '`Class` = ?');
            values.push(
                selectedClass.classID,
                selectedClass.ClassName
            );
        }

        values.push(studentID);

        const sql = `
            UPDATE students
            SET ${updates.join(', ')}
            WHERE studentID = ?
        `;

        await db.promise().execute(sql, values);

        return res.status(200).json({
            success: true,
            message: 'Student updated successfully.'
        });

    } catch (error) {
        console.error('Update student error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to update student.'
        });
    }
};

// =====================================
// DELETE STUDENT
// =====================================

const deleteStudent = async (req, res) => {
    try {
        const studentID = Number(req.params.id);

        if (!Number.isInteger(studentID) || studentID <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid student ID.'
            });
        }

        const [result] = await db.promise().execute(
            'DELETE FROM students WHERE studentID = ?',
            [studentID]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Student not found.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Student deleted successfully.'
        });

    } catch (error) {
        console.error('Delete student error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to delete student.'
        });
    }
};

// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
    registerStudent,
    getAllStudents,
    getStudentById,
    updateStudent,
    deleteStudent
};
