
const db = require("../config/db");

// Validate email address.
const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// Validate Rwanda phone numbers.
const isValidPhone = (phone) => {
    return /^(?:\+250|0)7\d{8}$/.test(phone);
};

// Shared teacher SELECT query.
const TEACHER_SELECT = `
    SELECT
        teacherID,
        FirstName,
        LastName,
        Gender,
        PhoneNumber,
        email,
        Subject,
        created_at
    FROM teachers
`;

// ======================================
// 1. REGISTER TEACHER
// ======================================

const registerTeacher = async (req, res) => {
    try {
        const {
            FirstName,
            LastName,
            Gender,
            PhoneNumber,
            email,
            Subject
        } = req.body;

        // Check required fields.
        if (
            !FirstName?.trim() ||
            !LastName?.trim() ||
            !Gender ||
            !PhoneNumber?.trim() ||
            !email?.trim() ||
            !Subject?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required teacher information."
            });
        }

        // Validate gender.
        if (!["Male", "Female"].includes(Gender)) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid gender."
            });
        }

        // Validate email.
        if (!isValidEmail(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        // Validate phone number.
        if (!isValidPhone(PhoneNumber.trim())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid Rwanda phone number."
            });
        }

        // Check duplicate email.
        const [existingEmail] = await db.promise().execute(
            "SELECT teacherID FROM teachers WHERE email = ?",
            [email.trim()]
        );

        if (existingEmail.length > 0) {
            return res.status(409).json({
                success: false,
                message: "A teacher with this email already exists."
            });
        }

        // Check duplicate phone.
        const [existingPhone] = await db.promise().execute(
            "SELECT teacherID FROM teachers WHERE PhoneNumber = ?",
            [PhoneNumber.trim()]
        );

        if (existingPhone.length > 0) {
            return res.status(409).json({
                success: false,
                message: "A teacher with this phone number already exists."
            });
        }

        // Insert teacher into database.
        const sql = `
            INSERT INTO teachers
            (
                FirstName,
                LastName,
                Gender,
                PhoneNumber,
                email,
                Subject
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        const values = [
            FirstName.trim(),
            LastName.trim(),
            Gender,
            PhoneNumber.trim(),
            email.trim(),
            Subject.trim()
        ];

        const [result] = await db.promise().execute(sql, values);

        return res.status(201).json({
            success: true,
            message: "Teacher registered successfully.",
            teacherID: result.insertId
        });

    } catch (error) {
        console.error("Register teacher error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to register teacher."
        });
    }
};

// ======================================
// 2. GET ALL TEACHERS
// ======================================

const getAllTeachers = async (req, res) => {
    try {
        const search = String(req.query.search || "").trim();

        let sql = TEACHER_SELECT;
        const values = [];

        if (search) {
            sql += `
                WHERE CAST(teacherID AS CHAR) LIKE ?
                OR FirstName LIKE ?
                OR LastName LIKE ?
                OR Gender LIKE ?
                OR PhoneNumber LIKE ?
                OR email LIKE ?
                OR Subject LIKE ?
            `;

            const keyword = `%${search}%`;

            values.push(...Array(7).fill(keyword));
        }

        sql += " ORDER BY teacherID DESC";

        const [teachers] = await db.promise().execute(
            sql,
            values
        );

        return res.status(200).json(teachers);

    } catch (error) {
        console.error("Get teachers error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve teachers."
        });
    }
};

// ======================================
// 3. GET TEACHER BY ID
// ======================================

const getTeacherById = async (req, res) => {
    try {
        const teacherID = Number(req.params.id);

        if (!Number.isInteger(teacherID) || teacherID <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid teacher ID."
            });
        }

        const [teachers] = await db.promise().execute(
            `${TEACHER_SELECT} WHERE teacherID = ?`,
            [teacherID]
        );

        if (teachers.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found."
            });
        }

        return res.status(200).json(teachers[0]);

    } catch (error) {
        console.error("Get teacher by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve teacher."
        });
    }
};

// ======================================
// 4. UPDATE TEACHER
// ======================================

const updateTeacher = async (req, res) => {
    try {
        const teacherID = Number(req.params.id);

        if (!Number.isInteger(teacherID) || teacherID <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid teacher ID."
            });
        }

        const allowedFields = [
            "FirstName",
            "LastName",
            "Gender",
            "PhoneNumber",
            "email",
            "Subject"
        ];

        const fields = allowedFields.filter((field) =>
            Object.prototype.hasOwnProperty.call(req.body, field)
        );

        if (fields.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No teacher information was provided."
            });
        }

        // Check whether teacher exists.
        const [existingTeacher] = await db.promise().execute(
            "SELECT teacherID FROM teachers WHERE teacherID = ?",
            [teacherID]
        );

        if (existingTeacher.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found."
            });
        }

        // Validate names.
        if (
            ("FirstName" in req.body && !req.body.FirstName?.trim()) ||
            ("LastName" in req.body && !req.body.LastName?.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "First name and last name cannot be empty."
            });
        }

        // Validate gender.
        if (
            "Gender" in req.body &&
            !["Male", "Female"].includes(req.body.Gender)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid gender."
            });
        }

        // Validate email.
        if (
            "email" in req.body &&
            (!req.body.email || !isValidEmail(req.body.email.trim()))
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        // Validate phone.
        if (
            "PhoneNumber" in req.body &&
            (!req.body.PhoneNumber ||
                !isValidPhone(req.body.PhoneNumber.trim()))
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid Rwanda phone number."
            });
        }

        // Build update query safely using allowed column names.
        const setClause = fields
            .map((field) => `\`${field}\` = ?`)
            .join(", ");

        const values = fields.map((field) => {
            const value = req.body[field];

            return typeof value === "string"
                ? value.trim()
                : value;
        });

        values.push(teacherID);

        const sql = `
            UPDATE teachers
            SET ${setClause}
            WHERE teacherID = ?
        `;

        await db.promise().execute(sql, values);

        return res.status(200).json({
            success: true,
            message: "Teacher updated successfully."
        });

    } catch (error) {
        console.error("Update teacher error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update teacher."
        });
    }
};

// ======================================
// 5. DELETE TEACHER
// ======================================

const deleteTeacher = async (req, res) => {
    try {
        const teacherID = Number(req.params.id);

        if (!Number.isInteger(teacherID) || teacherID <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid teacher ID."
            });
        }

        const [existingTeacher] = await db.promise().execute(
            "SELECT teacherID FROM teachers WHERE teacherID = ?",
            [teacherID]
        );

        if (existingTeacher.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found."
            });
        }

        await db.promise().execute(
            "DELETE FROM teachers WHERE teacherID = ?",
            [teacherID]
        );

        return res.status(200).json({
            success: true,
            message: "Teacher deleted successfully."
        });

    } catch (error) {
        console.error("Delete teacher error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete teacher. Check whether this teacher is assigned to a class."
        });
    }
};

// ======================================
// EXPORT CONTROLLER FUNCTIONS
// ======================================

module.exports = {
    registerTeacher,
    getAllTeachers,
    getTeacherById,
    updateTeacher,
    deleteTeacher
};
