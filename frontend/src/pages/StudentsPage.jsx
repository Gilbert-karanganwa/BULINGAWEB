
import { useEffect, useMemo, useState } from "react";
import Field from "../components/Field.jsx";
import Icon from "../components/Icon.jsx";
import RecordTable from "../components/RecordTable.jsx";
import api from "../api.js";
import "./StudentsPage.css";

const EMPTY = {
  firstName: "",
  lastName: "",
  gender: "",
  dob: "",
  classId: "",
  guardianPhone: "",
  email: "",
};

const PHONE = /^(?:\+250|0)7\d{8}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getRecords(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  return [];
}

function validate(values) {
  const errors = {};

  if (!values.firstName.trim()) {
    errors.firstName = "First name is required";
  }

  if (!values.lastName.trim()) {
    errors.lastName = "Last name is required";
  }

  if (!values.gender) {
    errors.gender = "Please select gender";
  }

  if (!values.dob) {
    errors.dob = "Date of birth is required";
  } else if (values.dob > new Date().toISOString().slice(0, 10)) {
    errors.dob = "Date cannot be in the future";
  }

  if (!values.classId) {
    errors.classId = "Please select a class";
  }

  if (!PHONE.test(values.guardianPhone.trim())) {
    errors.guardianPhone = "Enter a valid Rwanda phone number";
  }

  if (values.email && !EMAIL.test(values.email.trim())) {
    errors.email = "Enter a valid email address";
  }

  return errors;
}

function formatDate(value) {
  if (!value) return "Not provided";
  return String(value).slice(0, 10);
}

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [classLoading, setClassLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const [showForm, setShowForm] = useState(true);

  const fetchClasses = async () => {
    setClassLoading(true);

    try {
      const response = await api.get("/classes");
      setClasses(getRecords(response.data, "classes"));
    } catch (error) {
      console.error("Fetch classes error:", error);
      setClasses([]);
      setNotice({
        type: "error",
        message:
          error.response?.data?.message ||
          "Unable to load registered classes.",
      });
    } finally {
      setClassLoading(false);
    }
  };

  const fetchStudents = async (showLoader = true) => {
    if (showLoader) setLoading(true);

    try {
      const response = await api.get("/students");
      setStudents(getRecords(response.data, "students"));
    } catch (error) {
      console.error("Fetch students error:", error);
      setNotice({
        type: "error",
        message:
          error.response?.data?.message ||
          "Unable to retrieve student records.",
      });
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
    fetchStudents();
  }, []);

  const getClassName = (student) => {
    const found = classes.find(
      (item) => Number(item.classID) === Number(student.ClassID)
    );

    return (
      student.ClassName ||
      found?.ClassName ||
      student.Class ||
      "Not assigned"
    );
  };

  const stats = useMemo(() => {
    const male = students.filter(
      (student) => String(student.Gender).toLowerCase() === "male"
    ).length;

    const female = students.filter(
      (student) => String(student.Gender).toLowerCase() === "female"
    ).length;

    const assigned = students.filter(
      (student) => student.ClassID || student.ClassName || student.Class
    ).length;

    return {
      total: students.length,
      male,
      female,
      assigned,
    };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const search = query.trim().toLowerCase();

    if (!search) return students;

    return students.filter((student) => {
      const text = [
        student.studentID,
        student.FirstName,
        student.LastName,
        student.Gender,
        getClassName(student),
        student.PhoneNumber,
        student.email,
      ]
        .join(" ")
        .toLowerCase();

      return text.includes(search);
    });
  }, [students, query, classes]);

  const handleChange = (key) => (event) => {
    setValues((previous) => ({
      ...previous,
      [key]: event.target.value,
    }));

    setErrors((previous) => ({
      ...previous,
      [key]: "",
    }));

    setNotice(null);
  };

  const clearForm = () => {
    setValues({ ...EMPTY });
    setErrors({});
    setEditingStudent(null);
    setNotice(null);
  };

  const prepareStudentData = () => ({
    FirstName: values.firstName.trim(),
    LastName: values.lastName.trim(),
    Gender: values.gender,
    DateOfBirth: values.dob,
    ClassID: Number(values.classId),
    PhoneNumber: values.guardianPhone.trim(),
    email: values.email.trim() || null,
  });

  const submit = async (event) => {
    event.preventDefault();

    const foundErrors = validate(values);
    setErrors(foundErrors);

    if (Object.keys(foundErrors).length > 0) {
      setNotice({
        type: "error",
        message: "Please correct the highlighted fields.",
      });
      return;
    }

    const selectedClass = classes.find(
      (item) => String(item.classID) === String(values.classId)
    );

    if (!selectedClass) {
      setNotice({
        type: "error",
        message: "Please select a valid registered class.",
      });
      return;
    }

    setSaving(true);
    setNotice(null);

    try {
      const studentData = prepareStudentData();

      if (editingStudent) {
        await api.put(
          `/students/${editingStudent.studentID}`,
          studentData
        );

        setNotice({
          type: "success",
          message: "Student details updated successfully.",
        });
      } else {
        await api.post("/students", studentData);

        setNotice({
          type: "success",
          message: "New student registered successfully.",
        });
      }

      setValues({ ...EMPTY });
      setErrors({});
      setEditingStudent(null);

      await fetchStudents(false);
    } catch (error) {
      console.error("Save student error:", error);

      setNotice({
        type: "error",
        message:
          error.response?.data?.message ||
          (editingStudent
            ? "Failed to update student. Please try again."
            : "Failed to register student. Please try again."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleView = (student) => {
    setSelectedStudent(student);
    setShowViewModal(true);
  };

  const handleEdit = (student) => {
    setEditingStudent(student);

    setValues({
      firstName: student.FirstName || "",
      lastName: student.LastName || "",
      gender: student.Gender || "",
      dob: student.DateOfBirth
        ? String(student.DateOfBirth).slice(0, 10)
        : "",
      classId: String(student.ClassID || ""),
      guardianPhone: student.PhoneNumber || "",
      email: student.email || "",
    });

    setErrors({});
    setNotice(null);
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const removeStudent = async (student) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.FirstName} ${student.LastName}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setNotice(null);

    try {
      await api.delete(`/students/${student.studentID}`);

      setNotice({
        type: "success",
        message: "Student record deleted successfully.",
      });

      if (editingStudent?.studentID === student.studentID) {
        clearForm();
      }

      if (selectedStudent?.studentID === student.studentID) {
        setShowViewModal(false);
        setSelectedStudent(null);
      }

      await fetchStudents(false);
    } catch (error) {
      console.error("Delete student error:", error);

      setNotice({
        type: "error",
        message:
          error.response?.data?.message ||
          "Failed to delete student. Please try again.",
      });
    }
  };

  const closeModal = () => {
    setShowViewModal(false);
    setSelectedStudent(null);
  };

  return (
    <div className="btss-students">
      <div className="students-heading">
        <div>
          <span className="students-eyebrow">SCHOOL ADMINISTRATION</span>
          <h2>Students Management</h2>
          <p>Register, manage and view student records.</p>
        </div>

        <button
          type="button"
          className="students-primary-btn"
          onClick={() => {
            clearForm();
            setShowForm((previous) => !previous);
          }}
        >
          <Icon name={showForm ? "x" : "user-plus"} />
          {showForm ? "Close Form" : "Register Student"}
        </button>
      </div>

      {notice && (
        <div
          className={`students-alert ${notice.type}`}
          role="status"
        >
          <Icon
            name={
              notice.type === "success"
                ? "check-circle"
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

      <div className="students-stats">
        <div className="students-stat-card">
          <div className="students-stat-icon blue">
            <Icon name="users" />
          </div>
          <div>
            <span>Total Students</span>
            <strong>{stats.total}</strong>
            <small>Registered student records</small>
          </div>
        </div>

        <div className="students-stat-card">
          <div className="students-stat-icon green">
            <Icon name="user" />
          </div>
          <div>
            <span>Male Students</span>
            <strong>{stats.male}</strong>
            <small>Male student records</small>
          </div>
        </div>

        <div className="students-stat-card">
          <div className="students-stat-icon purple">
            <Icon name="user" />
          </div>
          <div>
            <span>Female Students</span>
            <strong>{stats.female}</strong>
            <small>Female student records</small>
          </div>
        </div>

        <div className="students-stat-card">
          <div className="students-stat-icon orange">
            <Icon name="graduation-cap" />
          </div>
          <div>
            <span>Assigned to Class</span>
            <strong>{stats.assigned}</strong>
            <small>Students with a class</small>
          </div>
        </div>
      </div>

      {showForm && (
        <section className="students-panel students-form-panel">
          <div className="students-panel-heading">
            <div className="students-panel-title-icon">
              <Icon name={editingStudent ? "edit" : "user-plus"} />
            </div>

            <div>
              <h3>
                {editingStudent ? "Update Student" : "Register New Student"}
              </h3>
              <p>
                {editingStudent
                  ? `Editing student record #${editingStudent.studentID}`
                  : "Enter the student's information below."}
              </p>
            </div>
          </div>

          <form onSubmit={submit} noValidate>
            <div className="students-form-section">
              <h4>Personal Information</h4>

              <div className="students-form-grid">
                <Field label="First Name" error={errors.firstName}>
                  <input
                    type="text"
                    value={values.firstName}
                    onChange={handleChange("firstName")}
                    placeholder="Enter first name"
                    autoComplete="given-name"
                  />
                </Field>

                <Field label="Last Name" error={errors.lastName}>
                  <input
                    type="text"
                    value={values.lastName}
                    onChange={handleChange("lastName")}
                    placeholder="Enter last name"
                    autoComplete="family-name"
                  />
                </Field>

                <Field label="Gender" error={errors.gender}>
                  <select
                    value={values.gender}
                    onChange={handleChange("gender")}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </Field>

                <Field label="Date of Birth" error={errors.dob}>
                  <input
                    type="date"
                    value={values.dob}
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={handleChange("dob")}
                  />
                </Field>
              </div>
            </div>

            <div className="students-form-section">
              <h4>School and Contact Information</h4>

              <div className="students-form-grid">
                <Field label="Class" error={errors.classId}>
                  <select
                    value={values.classId}
                    onChange={handleChange("classId")}
                    disabled={classLoading || classes.length === 0}
                  >
                    <option value="">
                      {classLoading
                        ? "Loading classes..."
                        : classes.length === 0
                          ? "No registered classes"
                          : "Select class"}
                    </option>

                    {classes.map((item) => (
                      <option
                        key={item.classID}
                        value={String(item.classID)}
                      >
                        {item.ClassName}
                        {item.Level ? ` — ${item.Level}` : ""}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Parent / Guardian Phone"
                  error={errors.guardianPhone}
                >
                  <input
                    type="tel"
                    value={values.guardianPhone}
                    onChange={handleChange("guardianPhone")}
                    placeholder="07XXXXXXXX or +2507XXXXXXXX"
                    autoComplete="tel"
                  />
                </Field>

                <Field label="Email Address" error={errors.email}>
                  <input
                    type="email"
                    value={values.email}
                    onChange={handleChange("email")}
                    placeholder="Enter email address (optional)"
                    autoComplete="email"
                  />
                </Field>
              </div>
            </div>

            <div className="students-form-actions">
              <button
                type="submit"
                className="students-primary-btn"
                disabled={
                  saving ||
                  classLoading ||
                  classes.length === 0
                }
              >
                <Icon name={saving ? "loader" : editingStudent ? "check" : "plus"} />
                {saving
                  ? "Saving..."
                  : editingStudent
                    ? "Update Student"
                    : "Register Student"}
              </button>

              <button
                type="button"
                className="students-secondary-btn"
                onClick={clearForm}
                disabled={saving}
              >
                {editingStudent ? "Cancel Update" : "Clear Form"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="students-panel students-records-panel">
        <div className="students-records-heading">
          <div>
            <h3>Registered Students</h3>
            <p>
              Showing {filteredStudents.length} of {students.length} students
            </p>
          </div>

          <div className="students-record-tools">
            <div className="students-search">
              <Icon name="search" />
              <input
                type="search"
                placeholder="Search by name, ID, class..."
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

            <button
              type="button"
              className="students-refresh-btn"
              onClick={() => {
                fetchStudents();
                fetchClasses();
              }}
              disabled={loading || classLoading}
              title="Refresh records"
            >
              <Icon name="refresh-cw" />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="students-loading">
            <Icon name="loader" />
            <span>Loading student records...</span>
          </div>
        ) : (
          <div className="students-table-wrap">
            <RecordTable
              rows={filteredStudents}
              empty={
                query
                  ? "No students match your search."
                  : "No students have been registered yet."
              }
              columns={[
                {
                  label: "Student ID",
                  key: "studentID",
                },
                {
                  label: "Full Name",
                  render: (student) =>
                    `${student.FirstName || ""} ${student.LastName || ""}`.trim(),
                },
                {
                  label: "Gender",
                  key: "Gender",
                },
                {
                  label: "Class",
                  render: (student) => getClassName(student),
                },
                {
                  label: "Phone Number",
                  key: "PhoneNumber",
                },
                {
                  label: "Email",
                  render: (student) => student.email || "—",
                },
              ]}
              onView={handleView}
              onEdit={handleEdit}
              onRemove={removeStudent}
            />
          </div>
        )}
      </section>

      {showViewModal && selectedStudent && (
        <div
          className="students-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="students-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="students-modal-header">
              <div className="students-modal-avatar">
                {selectedStudent.FirstName?.charAt(0)?.toUpperCase() || "S"}
              </div>

              <div>
                <h3 id="student-modal-title">Student Details</h3>
                <p>
                  Student record #{selectedStudent.studentID}
                </p>
              </div>

              <button
                type="button"
                className="students-modal-close"
                aria-label="Close"
                onClick={closeModal}
              >
                <Icon name="x" />
              </button>
            </div>

            <div className="students-detail-grid">
              <div className="students-detail-item">
                <span>First Name</span>
                <strong>{selectedStudent.FirstName || "—"}</strong>
              </div>

              <div className="students-detail-item">
                <span>Last Name</span>
                <strong>{selectedStudent.LastName || "—"}</strong>
              </div>

              <div className="students-detail-item">
                <span>Gender</span>
                <strong>{selectedStudent.Gender || "—"}</strong>
              </div>

              <div className="students-detail-item">
                <span>Date of Birth</span>
                <strong>{formatDate(selectedStudent.DateOfBirth)}</strong>
              </div>

              <div className="students-detail-item">
                <span>Class</span>
                <strong>{getClassName(selectedStudent)}</strong>
              </div>

              <div className="students-detail-item">
                <span>Parent / Guardian Phone</span>
                <strong>{selectedStudent.PhoneNumber || "—"}</strong>
              </div>

              <div className="students-detail-item full">
                <span>Email Address</span>
                <strong>{selectedStudent.email || "Not provided"}</strong>
              </div>
            </div>

            <div className="students-modal-actions">
              <button
                type="button"
                className="students-secondary-btn"
                onClick={closeModal}
              >
                Close
              </button>

              <button
                type="button"
                className="students-primary-btn"
                onClick={() => {
                  closeModal();
                  handleEdit(selectedStudent);
                }}
              >
                <Icon name="edit" />
                Edit Student
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
