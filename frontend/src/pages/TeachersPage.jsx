
import { useEffect, useMemo, useState } from "react";

import Field from "../components/Field.jsx";
import Icon from "../components/Icon.jsx";
import RecordTable from "../components/RecordTable.jsx";
import { Trade } from "../data/stats.js";
import api from "../api.js";

import "./TeachersPage.css";

const EMPTY = {
  firstName: "",
  lastName: "",
  gender: "",
  email: "",
  phone: "",
  Trade: "",
};

// Rwanda phone number validation.
const PHONE = /^(?:\+250|0)7\d{8}$/;

// Email validation.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Get teacher records from the API response.
function getRecords(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.teachers)) return data.teachers;
  return [];
}

// Validate form fields.
function validate(values) {
  const errors = {};

  if (!values.firstName.trim()) {
    errors.firstName = "First name is required";
  }

  if (!values.lastName.trim()) {
    errors.lastName = "Last name is required";
  }

  if (!values.gender) {
    errors.gender = "Please select a gender";
  }

  if (!EMAIL.test(values.email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (!PHONE.test(values.phone.trim())) {
    errors.phone = "Enter a valid Rwanda phone number";
  }

  if (!values.Trade) {
    errors.Trade = "Please select a trade";
  }

  return errors;
}

// Get error messages from the backend.
function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    "Something went wrong. Please try again."
  );
}

// Get teacher phone number.
function getTeacherPhone(teacher) {
  return teacher.PhoneNumber || teacher.phone || "—";
}

// Get teacher subject.
function getTeacherSubject(teacher) {
  return teacher.Subject || teacher.Trade || "Not assigned";
}

// Generate teacher registration number.
function getRegistrationNumber(teacher) {
  return `TCH-${String(teacher.teacherID || "").padStart(4, "0")}`;
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState([]);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [showForm, setShowForm] = useState(true);
  const [editingTeacherId, setEditingTeacherId] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);

  const isEditing = editingTeacherId !== null;

  // ======================================
  // FETCH TEACHERS
  // ======================================

  const fetchTeachers = async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    }

    try {
      const response = await api.get("/teachers");

      setTeachers(getRecords(response.data));
    } catch (error) {
      console.error("Fetch teachers error:", error);

      setNotice({
        type: "error",
        message: getErrorMessage(error),
      });
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  // ======================================
  // TEACHER STATISTICS
  // ======================================

  const stats = useMemo(() => {
    const male = teachers.filter(
      (teacher) =>
        String(teacher.Gender).toLowerCase() === "male"
    ).length;

    const female = teachers.filter(
      (teacher) =>
        String(teacher.Gender).toLowerCase() === "female"
    ).length;

    const trades = new Set(
      teachers
        .map(getTeacherSubject)
        .filter((subject) => subject !== "Not assigned")
    );

    return {
      total: teachers.length,
      male,
      female,
      trades: trades.size,
    };
  }, [teachers]);

  // ======================================
  // SEARCH TEACHERS
  // ======================================

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();

    if (!search) return teachers;

    return teachers.filter((teacher) => {
      const searchableText = [
        teacher.teacherID,
        getRegistrationNumber(teacher),
        teacher.FirstName,
        teacher.LastName,
        teacher.Gender,
        getTeacherSubject(teacher),
        getTeacherPhone(teacher),
        teacher.email,
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(search);
    });
  }, [teachers, query]);

  // ======================================
  // HANDLE FORM INPUTS
  // ======================================

  const handleChange = (key) => (event) => {
    setValues((current) => ({
      ...current,
      [key]: event.target.value,
    }));

    setErrors((current) => ({
      ...current,
      [key]: "",
    }));

    setNotice(null);
  };

  // ======================================
  // CLEAR FORM
  // ======================================

  const clearForm = () => {
    setValues({ ...EMPTY });
    setErrors({});
  };

  // ======================================
  // CANCEL EDITING
  // ======================================

  const cancelEdit = () => {
    setEditingTeacherId(null);
    clearForm();

    setNotice({
      type: "info",
      message: "Teacher editing cancelled.",
    });
  };

  // ======================================
  // EDIT TEACHER
  // ======================================

  const handleEdit = (teacher) => {
    if (!teacher.teacherID) {
      setNotice({
        type: "error",
        message: "Cannot identify this teacher's database record.",
      });

      return;
    }

    setEditingTeacherId(teacher.teacherID);

    setValues({
      firstName: teacher.FirstName || "",
      lastName: teacher.LastName || "",
      gender: teacher.Gender || "",
      email: teacher.email || "",
      phone: teacher.PhoneNumber || teacher.phone || "",
      Trade: teacher.Subject || teacher.Trade || "",
    });

    setErrors({});

    setNotice({
      type: "info",
      message: `Editing ${teacher.FirstName} ${teacher.LastName}.`,
    });

    setShowForm(true);
    setShowViewModal(false);
    setSelectedTeacher(null);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ======================================
  // REGISTER / UPDATE TEACHER
  // ======================================

  const submit = async (event) => {
    event.preventDefault();

    const validationErrors = validate(values);

    setErrors(validationErrors);
    setNotice(null);

    if (Object.keys(validationErrors).length > 0) {
      setNotice({
        type: "error",
        message: "Please correct the highlighted fields.",
      });

      return;
    }

    // These property names match the database columns
    // and the corrected backend controller.
    const teacherData = {
      FirstName: values.firstName.trim(),
      LastName: values.lastName.trim(),
      Gender: values.gender,
      email: values.email.trim(),
      PhoneNumber: values.phone.trim(),
      Subject: values.Trade,
    };

    try {
      setSaving(true);

      if (isEditing) {
        await api.put(
          `/teachers/${editingTeacherId}`,
          teacherData
        );

        setNotice({
          type: "success",
          message: `${teacherData.FirstName} ${teacherData.LastName} was updated successfully.`,
        });

        setEditingTeacherId(null);
      } else {
        await api.post("/teachers", teacherData);

        setNotice({
          type: "success",
          message: `${teacherData.FirstName} ${teacherData.LastName} was registered successfully.`,
        });
      }

      clearForm();

      await fetchTeachers(false);
    } catch (error) {
      console.error(
        isEditing
          ? "Update teacher error:"
          : "Register teacher error:",
        error
      );

      setNotice({
        type: "error",
        message: getErrorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // DELETE TEACHER
  // ======================================

  const removeTeacher = async (teacher) => {
    const id = teacher.teacherID;

    if (!id) {
      setNotice({
        type: "error",
        message: "Cannot identify this teacher's database record.",
      });

      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${teacher.FirstName} ${teacher.LastName}?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setNotice(null);

      await api.delete(`/teachers/${id}`);

      setNotice({
        type: "success",
        message: `${teacher.FirstName} ${teacher.LastName} was removed successfully.`,
      });

      if (selectedTeacher?.teacherID === id) {
        setShowViewModal(false);
        setSelectedTeacher(null);
      }

      if (editingTeacherId === id) {
        setEditingTeacherId(null);
        clearForm();
      }

      await fetchTeachers(false);
    } catch (error) {
      console.error("Delete teacher error:", error);

      setNotice({
        type: "error",
        message: getErrorMessage(error),
      });
    } finally {
      setDeletingId(null);
    }
  };

  // ======================================
  // VIEW TEACHER DETAILS
  // ======================================

  const handleView = (teacher) => {
    setSelectedTeacher(teacher);
    setShowViewModal(true);
  };

  const closeModal = () => {
    setShowViewModal(false);
    setSelectedTeacher(null);
  };

  // ======================================
  // PAGE UI
  // ======================================

  return (
    <div className="btss-teachers">

      {/* PAGE HEADER */}

      <div className="teachers-heading">
        <div>
          <span className="teachers-eyebrow">
            SCHOOL ADMINISTRATION
          </span>

          <h2>Teachers Management</h2>

          <p>
            Register, view and manage Bulinga TSS teaching staff.
          </p>
        </div>

        <button
          type="button"
          className="teachers-primary-btn"
          onClick={() => {
            if (isEditing) {
              cancelEdit();
              setShowForm(true);
            } else {
              clearForm();
              setShowForm((previous) => !previous);
            }
          }}
        >
          <Icon name={showForm ? "x" : "user-plus"} />

          {showForm ? "Close Form" : "Register Teacher"}
        </button>
      </div>

      {/* NOTIFICATIONS */}

      {notice && (
        <div
          className={`teachers-alert ${notice.type}`}
          role="status"
        >
          <Icon
            name={
              notice.type === "success"
                ? "check-circle"
                : notice.type === "info"
                  ? "info"
                  : "alert-circle"
            }
          />

          <span>{notice.message}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice(null)}
          >
            <Icon name="x" />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="teachers-stats">

        <div className="teachers-stat-card">
          <div className="teachers-stat-icon blue">
            <Icon name="users" />
          </div>

          <div>
            <span>Total Teachers</span>
            <strong>{stats.total}</strong>
            <small>Registered teaching staff</small>
          </div>
        </div>

        <div className="teachers-stat-card">
          <div className="teachers-stat-icon green">
            <Icon name="user" />
          </div>

          <div>
            <span>Male Teachers</span>
            <strong>{stats.male}</strong>
            <small>Male staff records</small>
          </div>
        </div>

        <div className="teachers-stat-card">
          <div className="teachers-stat-icon purple">
            <Icon name="user" />
          </div>

          <div>
            <span>Female Teachers</span>
            <strong>{stats.female}</strong>
            <small>Female staff records</small>
          </div>
        </div>

        <div className="teachers-stat-card">
          <div className="teachers-stat-icon orange">
            <Icon name="book-open" />
          </div>

          <div>
            <span>Trades Represented</span>
            <strong>{stats.trades}</strong>
            <small>Different teaching subjects</small>
          </div>
        </div>

      </div>

      {/* REGISTER / UPDATE FORM */}

      {showForm && (
        <section className="teachers-panel">

          <div className="teachers-panel-heading">
            <div className="teachers-panel-title-icon">
              <Icon name={isEditing ? "edit" : "user-plus"} />
            </div>

            <div>
              <h3>
                {isEditing
                  ? "Update Teacher Information"
                  : "Register New Teacher"}
              </h3>

              <p>
                {isEditing
                  ? "Change the teacher's information and save your updates."
                  : "Enter the teacher's personal and professional information."}
              </p>
            </div>
          </div>

          <form onSubmit={submit} noValidate>

            {/* PERSONAL INFORMATION */}

            <div className="teachers-form-section">
              <h4>Personal Information</h4>

              <div className="teachers-form-grid">

                <Field
                  label="First Name"
                  error={errors.firstName}
                >
                  <input
                    type="text"
                    value={values.firstName}
                    onChange={handleChange("firstName")}
                    placeholder="Enter first name"
                    autoComplete="given-name"
                  />
                </Field>

                <Field
                  label="Last Name"
                  error={errors.lastName}
                >
                  <input
                    type="text"
                    value={values.lastName}
                    onChange={handleChange("lastName")}
                    placeholder="Enter last name"
                    autoComplete="family-name"
                  />
                </Field>

                <Field
                  label="Gender"
                  error={errors.gender}
                >
                  <select
                    value={values.gender}
                    onChange={handleChange("gender")}
                  >
                    <option value="">Select gender</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </Field>

                <Field
                  label="Email Address"
                  error={errors.email}
                >
                  <input
                    type="email"
                    value={values.email}
                    onChange={handleChange("email")}
                    placeholder="example@email.com"
                    autoComplete="email"
                  />
                </Field>

                <Field
                  label="Phone Number"
                  error={errors.phone}
                >
                  <input
                    type="tel"
                    value={values.phone}
                    onChange={handleChange("phone")}
                    placeholder="0780000000"
                    autoComplete="tel"
                  />
                </Field>

              </div>
            </div>

            {/* PROFESSIONAL INFORMATION */}

            <div className="teachers-form-section">
              <h4>Professional Information</h4>

              <div className="teachers-form-grid">

                <Field
                  label="Trade / Teaching Subject"
                  error={errors.Trade}
                >
                  <select
                    value={values.Trade}
                    onChange={handleChange("Trade")}
                  >
                    <option value="">Select trade</option>

                    {Trade.map((trade) => (
                      <option key={trade} value={trade}>
                        {trade}
                      </option>
                    ))}
                  </select>
                </Field>

              </div>
            </div>

            {/* FORM BUTTONS */}

            <div className="teachers-form-actions">

              <button
                type="submit"
                className="teachers-primary-btn"
                disabled={saving}
              >
                <Icon
                  name={
                    saving
                      ? "loader"
                      : isEditing
                        ? "save"
                        : "user-plus"
                  }
                />

                {saving
                  ? isEditing
                    ? "Updating..."
                    : "Registering..."
                  : isEditing
                    ? "Update Teacher"
                    : "Register Teacher"}
              </button>

              {isEditing ? (
                <button
                  type="button"
                  className="teachers-secondary-btn"
                  onClick={cancelEdit}
                  disabled={saving}
                >
                  Cancel Editing
                </button>
              ) : (
                <button
                  type="button"
                  className="teachers-secondary-btn"
                  onClick={clearForm}
                  disabled={saving}
                >
                  Clear Form
                </button>
              )}

            </div>

          </form>
        </section>
      )}

      {/* REGISTERED TEACHERS */}

      <section className="teachers-panel teachers-records-panel">

        <div className="teachers-records-heading">

          <div>
            <h3>Registered Teachers</h3>

            <p>
              Showing {rows.length} of {teachers.length} teachers
            </p>
          </div>

          <div className="teachers-record-tools">

            {/* SEARCH */}

            <div className="teachers-search">
              <Icon name="search" />

              <input
                type="search"
                placeholder="Search name, ID, trade or phone..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />

              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <Icon name="x" />
                </button>
              )}
            </div>

            {/* REFRESH */}

            <button
              type="button"
              className="teachers-refresh-btn"
              onClick={() => fetchTeachers()}
              disabled={loading}
              title="Refresh teacher records"
            >
              <Icon name="refresh-cw" />
              Refresh
            </button>

          </div>
        </div>

        {/* TEACHERS TABLE */}

        {loading ? (
          <div className="teachers-loading">
            <Icon name="loader" />
            <span>Loading teacher records...</span>
          </div>
        ) : (
          <div className="teachers-table-wrap">

            <RecordTable
              rows={rows}
              empty={
                query
                  ? "No teachers match your search."
                  : "No teachers have been registered yet."
              }
              columns={[
                {
                  label: "Registration No.",
                  render: (teacher) =>
                    getRegistrationNumber(teacher),
                },
                {
                  label: "Full Name",
                  render: (teacher) =>
                    `${teacher.FirstName || ""} ${teacher.LastName || ""}`.trim(),
                },
                {
                  label: "Gender",
                  key: "Gender",
                },
                {
                  label: "Trade / Subject",
                  render: getTeacherSubject,
                },
                {
                  label: "Phone",
                  render: getTeacherPhone,
                },
                {
                  label: "Email",
                  render: (teacher) => teacher.email || "—",
                },
              ]}
              onView={handleView}
              onEdit={handleEdit}
              onRemove={removeTeacher}
            />

          </div>
        )}

        {deletingId !== null && (
          <div className="teachers-deleting">
            <Icon name="loader" />
            Removing teacher record...
          </div>
        )}

      </section>

      {/* TEACHER DETAILS MODAL */}

      {showViewModal && selectedTeacher && (
        <div
          className="teachers-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="teachers-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="teacher-modal-title"
            onClick={(event) => event.stopPropagation()}
          >

            {/* MODAL HEADER */}

            <div className="teachers-modal-header">

              <div className="teachers-modal-avatar">
                {selectedTeacher.FirstName?.charAt(0)?.toUpperCase() || "T"}
              </div>

              <div>
                <h3 id="teacher-modal-title">
                  Teacher Details
                </h3>

                <p>
                  {getRegistrationNumber(selectedTeacher)}
                </p>
              </div>

              <button
                type="button"
                className="teachers-modal-close"
                aria-label="Close"
                onClick={closeModal}
              >
                <Icon name="x" />
              </button>

            </div>

            {/* TEACHER INFORMATION */}

            <div className="teachers-detail-grid">

              <div className="teachers-detail-item">
                <span>First Name</span>
                <strong>
                  {selectedTeacher.FirstName || "—"}
                </strong>
              </div>

              <div className="teachers-detail-item">
                <span>Last Name</span>
                <strong>
                  {selectedTeacher.LastName || "—"}
                </strong>
              </div>

              <div className="teachers-detail-item">
                <span>Gender</span>
                <strong>
                  {selectedTeacher.Gender || "—"}
                </strong>
              </div>

              <div className="teachers-detail-item">
                <span>Trade / Subject</span>
                <strong>
                  {getTeacherSubject(selectedTeacher)}
                </strong>
              </div>

              <div className="teachers-detail-item">
                <span>Phone Number</span>
                <strong>
                  {getTeacherPhone(selectedTeacher)}
                </strong>
              </div>

              <div className="teachers-detail-item">
                <span>Email Address</span>
                <strong>
                  {selectedTeacher.email || "—"}
                </strong>
              </div>

            </div>

            {/* MODAL ACTIONS */}

            <div className="teachers-modal-actions">

              <button
                type="button"
                className="teachers-secondary-btn"
                onClick={closeModal}
              >
                Close
              </button>

              <button
                type="button"
                className="teachers-primary-btn"
                onClick={() => handleEdit(selectedTeacher)}
              >
                <Icon name="edit" />
                Edit Teacher
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
