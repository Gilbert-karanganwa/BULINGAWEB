import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import api from "../api.js";
import "./ClassesPage.css";

const EMPTY = { className: "", level: "", department: "", classTeacherID: "" };

const records = (data, key) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.[key])) return data[key];
    return [];
};

const messageFrom = (error) =>
    error.response?.data?.message || "The request could not be completed. Please try again.";

const norm = (value) => String(value ?? "").trim().toLowerCase();

const teacherName = (teacher) => {
    if (!teacher) return "Not assigned";
    return [teacher.FirstName || teacher.firstName, teacher.LastName || teacher.lastName]
        .filter(Boolean).join(" ") || "Unnamed teacher";
};

export default function ClassesPage({ user }) {
    const isAdmin = norm(user?.role) === "admin";
    const [classes, setClasses] = useState([]);
    const [students, setStudents] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [values, setValues] = useState({ ...EMPTY });
    const [editingID, setEditingID] = useState(null);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingID, setDeletingID] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [notice, setNotice] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const clearMessages = () => { setNotice(""); setErrorMessage(""); };

    const fetchData = useCallback(async (showLoader = true) => {
        if (showLoader) setLoading(true);
        try {
            const [classRes, studentRes, teacherRes] = await Promise.all([
                api.get("/classes"), api.get("/students"), api.get("/teachers")
            ]);
            setClasses(records(classRes.data, "classes"));
            setStudents(records(studentRes.data, "students"));
            setTeachers(records(teacherRes.data, "teachers"));
            setErrorMessage("");
        } catch (error) {
            setErrorMessage(messageFrom(error));
        } finally {
            if (showLoader) setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const getTeacher = (item) =>
        teachers.find((teacher) => Number(teacher.teacherID) === Number(item.ClassTeacherID));

    const getStudentCount = (item) => students.filter((student) => {
        if (student.ClassID !== null && student.ClassID !== undefined && student.ClassID !== "") {
            return Number(student.ClassID) === Number(item.classID);
        }
        return norm(student.Class) === norm(item.ClassName);
    }).length;

    const assignedClasses = classes.filter((item) => item.ClassTeacherID !== null &&
        item.ClassTeacherID !== undefined && item.ClassTeacherID !== "").length;

    const filteredClasses = useMemo(() => {
        const term = norm(search);
        if (!term) return classes;
        return classes.filter((item) => {
            const teacher = teachers.find((t) => Number(t.teacherID) === Number(item.ClassTeacherID));
            return [item.ClassName, item.Level, item.Department, teacherName(teacher)]
                .some((value) => norm(value).includes(term));
        });
    }, [classes, teachers, search]);

    const openCreate = () => {
        setValues({ ...EMPTY });
        setEditingID(null);
        setShowForm(true);
        clearMessages();
    };

    const openEdit = (item) => {
        setValues({
            className: item.ClassName || "",
            level: item.Level || "",
            department: item.Department || "",
            classTeacherID: item.ClassTeacherID ? String(item.ClassTeacherID) : ""
        });
        setEditingID(item.classID);
        setShowForm(true);
        clearMessages();
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingID(null);
        setValues({ ...EMPTY });
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setValues((current) => ({ ...current, [name]: value }));
        clearMessages();
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        clearMessages();

        if (!isAdmin) {
            setErrorMessage("Only administrators can create or edit classes.");
            return;
        }
        if (!values.className.trim() || !values.level || !values.department.trim()) {
            setErrorMessage("Please complete the class name, level and department.");
            return;
        }
        const duplicate = classes.some((item) =>
            norm(item.ClassName) === norm(values.className) &&
            Number(item.classID) !== Number(editingID)
        );
        if (duplicate) {
            setErrorMessage("A class with this name already exists.");
            return;
        }

        const payload = {
            ClassName: values.className.trim(),
            Level: values.level,
            Department: values.department.trim(),
            ClassTeacherID: values.classTeacherID ? Number(values.classTeacherID) : null
        };

        setSaving(true);
        try {
            if (editingID) {
                await api.put(`/classes/${editingID}`, payload);
                setNotice("Class information updated successfully.");
            } else {
                await api.post("/classes", payload);
                setNotice("Class registered successfully.");
            }
            closeForm();
            await fetchData(false);
        } catch (error) {
            setErrorMessage(messageFrom(error));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item) => {
        if (!isAdmin) return;
        const confirmed = window.confirm(
            `Delete "${item.ClassName}"? This action cannot be undone. Classes with enrolled students cannot be deleted.`
        );
        if (!confirmed) return;

        clearMessages();
        setDeletingID(item.classID);
        try {
            await api.delete(`/classes/${item.classID}`);
            setClasses((current) => current.filter((row) => Number(row.classID) !== Number(item.classID)));
            setNotice(`Class "${item.ClassName}" was deleted.`);
            if (editingID === item.classID) closeForm();
        } catch (error) {
            setErrorMessage(messageFrom(error));
        } finally {
            setDeletingID(null);
        }
    };

    return (
        <div className="btss-classes">
            <header className="bc-page-header">
                <div>
                    <span className="bc-eyebrow">SCHOOL ADMINISTRATION</span>
                    <h2>Classes Management</h2>
                    <p>Register classes, update class details, assign teachers and monitor enrollment.</p>
                </div>
                {isAdmin && (
                    <button type="button" className="bc-primary-btn" onClick={showForm ? closeForm : openCreate}>
                        <Icon name={showForm ? "x" : "plus"} />
                        {showForm ? "Close form" : "Register new class"}
                    </button>
                )}
            </header>

            {!isAdmin && <div className="bc-alert bc-alert-info">
                You have read-only access to classes. Contact an administrator to create, edit or delete records.
            </div>}

            {notice && <div className="bc-alert bc-alert-success" role="status">
                <Icon name="check-circle" /><span>{notice}</span>
                <button type="button" aria-label="Dismiss notification" onClick={() => setNotice("")}><Icon name="x" /></button>
            </div>}
            {errorMessage && <div className="bc-alert bc-alert-error" role="alert">
                <Icon name="alert-circle" /><span>{errorMessage}</span>
                <button type="button" aria-label="Dismiss error" onClick={() => setErrorMessage("")}><Icon name="x" /></button>
            </div>}

            <section className="bc-stats-grid">
                <article className="bc-stat-card"><div className="bc-stat-icon bc-blue"><Icon name="graduation-cap" /></div>
                    <div><span>Total classes</span><strong>{classes.length}</strong><small>Registered school classes</small></div></article>
                <article className="bc-stat-card"><div className="bc-stat-icon bc-green"><Icon name="users" /></div>
                    <div><span>Total students</span><strong>{students.length}</strong><small>{classes.reduce((sum, item) => sum + getStudentCount(item), 0)} linked to classes</small></div></article>
                <article className="bc-stat-card"><div className="bc-stat-icon bc-purple"><Icon name="user" /></div>
                    <div><span>Assigned teachers</span><strong>{assignedClasses}</strong><small>Classes with a class teacher</small></div></article>
                <article className="bc-stat-card"><div className="bc-stat-icon bc-orange"><Icon name="user-plus" /></div>
                    <div><span>Unassigned classes</span><strong>{classes.length - assignedClasses}</strong><small>Classes needing a teacher</small></div></article>
            </section>

            {showForm && isAdmin && <section className="bc-panel bc-form-panel" id="class-form">
                <div className="bc-section-heading">
                    <div><span className="bc-eyebrow">{editingID ? "UPDATE RECORD" : "NEW RECORD"}</span>
                        <h3>{editingID ? "Edit class information" : "Register a new class"}</h3>
                        <p>Complete the details below. Fields marked * are required.</p></div>
                    <button type="button" className="bc-icon-btn" aria-label="Close form" onClick={closeForm}><Icon name="x" /></button>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="bc-form-grid">
                        <label className="bc-field"><span>Class name <b>*</b></span>
                            <input name="className" value={values.className} onChange={handleChange} placeholder="e.g. L5 Software Development" maxLength={100} required /></label>
                        <label className="bc-field"><span>Level <b>*</b></span>
                            <select name="level" value={values.level} onChange={handleChange} required>
                                <option value="">Select level</option><option value="Level 3">Level 3</option><option value="Level 4">Level 4</option><option value="Level 5">Level 5</option>
                            </select></label>
                        <label className="bc-field"><span>Department / Trade <b>*</b></span>
                            <input name="department" value={values.department} onChange={handleChange} placeholder="e.g. Software Development" maxLength={100} required /></label>
                        <label className="bc-field"><span>Class teacher</span>
                            <select name="classTeacherID" value={values.classTeacherID} onChange={handleChange}>
                                <option value="">No teacher assigned</option>
                                {teachers.map((teacher) => <option key={teacher.teacherID} value={teacher.teacherID}>{teacherName(teacher)}</option>)}
                            </select></label>
                    </div>
                    {teachers.length === 0 && <p className="bc-form-hint">No teachers are registered yet. You can assign a teacher later.</p>}
                    <div className="bc-form-actions">
                        <button type="button" className="bc-secondary-btn" onClick={() => setValues({ ...EMPTY })} disabled={saving}>Clear fields</button>
                        <button type="submit" className="bc-primary-btn" disabled={saving}>
                            {saving ? "Saving..." : editingID ? "Save changes" : "Register class"}
                        </button>
                    </div>
                </form>
            </section>}

            <section className="bc-panel bc-list-panel">
                <div className="bc-list-header">
                    <div><span className="bc-eyebrow">CLASS DIRECTORY</span><h3>Registered classes</h3>
                        <p>Search and review class details, teacher assignments and enrollment.</p></div>
                    <div className="bc-search"><Icon name="search" />
                        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search classes..." aria-label="Search classes" /></div>
                </div>

                {loading ? <div className="bc-loading"><span className="bc-spinner" /><p>Loading classes...</p></div>
                    : filteredClasses.length === 0 ? <div className="bc-empty">
                        <div className="bc-empty-icon"><Icon name="graduation-cap" /></div>
                        <h3>{search ? "No matching classes" : "No classes yet"}</h3>
                        <p>{search ? "Try another class name, level or teacher." : "Register your first class to get started."}</p>
                        {!search && isAdmin && <button type="button" className="bc-primary-btn" onClick={openCreate}><Icon name="plus" />Register a class</button>}
                    </div> : <div className="bc-class-grid">
                        {filteredClasses.map((item) => {
                            const teacher = getTeacher(item);
                            const joinedName = [item.TeacherFirstName, item.TeacherLastName].filter(Boolean).join(" ");
                            const name = joinedName || teacherName(teacher);
                            const count = getStudentCount(item);
                            return <article className="bc-class-card" key={item.classID}>
                                <div className="bc-card-top">
                                    <div className="bc-class-symbol"><Icon name="graduation-cap" /></div>
                                    <span className="bc-class-number">CLS-{String(item.classID).padStart(4, "0")}</span>
                                </div>
                                <div className="bc-class-title"><h3>{item.ClassName}</h3><span className="bc-level-badge">{item.Level || "Level not set"}</span></div>
                                <p className="bc-department"><Icon name="book-open" />{item.Department || "No department specified"}</p>
                                <div className="bc-card-divider" />
                                <div className="bc-teacher-heading">
                                    <div className="bc-teacher-avatar"><Icon name="user" /></div>
                                    <div><span>CLASS TEACHER</span><strong>{name}</strong>
                                        {teacher?.PhoneNumber && <small>{teacher.PhoneNumber}</small>}</div>
                                    <span className={`bc-status ${item.ClassTeacherID ? "bc-status-assigned" : "bc-status-unassigned"}`}>{item.ClassTeacherID ? "Assigned" : "Unassigned"}</span>
                                </div>
                                <div className="bc-student-footer">
                                    <div className="bc-student-icon"><Icon name="users" /></div>
                                    <div><strong>{count}</strong><span>{count === 1 ? "Student enrolled" : "Students enrolled"}</span></div>
                                </div>
                                {isAdmin && <div className="bc-card-actions">
                                    <button type="button" className="bc-secondary-btn" onClick={() => openEdit(item)}><Icon name="edit" />Edit</button>
                                    <button type="button" className="bc-danger-btn" onClick={() => handleDelete(item)} disabled={deletingID === item.classID}>
                                        <Icon name="trash" />{deletingID === item.classID ? "Deleting..." : "Delete"}
                                    </button>
                                </div>}
                            </article>;
                        })}
                    </div>}
                {!loading && classes.length > 0 && <div className="bc-results-footer">Showing {filteredClasses.length} of {classes.length} classes</div>}
            </section>
        </div>
    );
}
