
import { useCallback, useEffect, useMemo, useState } from "react";
import StatCard from "./StatCard.jsx";
import Icon from "./Icon.jsx";
import api from "../api.js";
import "./Dashboard.css";

// ========================================
// HELPER FUNCTIONS
// ========================================

const fmt = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function getRecords(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  return [];
}

function getStudentClassId(student) {
  return student.ClassID ?? student.classID ?? null;
}

function getTeacherSubject(teacher) {
  return teacher.Subject || teacher.Trade || "Not assigned";
}

// ========================================
// DASHBOARD COMPONENT
// ========================================

export default function Dashboard({ onNavigate }) {
  // Dashboard data
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);

  // UI states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ======================================
  // FETCH DASHBOARD DATA
  // ======================================

  const fetchDashboardData = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const [
        studentResponse,
        teacherResponse,
        classResponse,
      ] = await Promise.all([
        api.get("/students"),
        api.get("/teachers"),
        api.get("/classes"),
      ]);

      setStudents(
        getRecords(studentResponse.data, "students")
      );

      setTeachers(
        getRecords(teacherResponse.data, "teachers")
      );

      setClasses(
        getRecords(classResponse.data, "classes")
      );
    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load dashboard information. Please check your connection."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ======================================
  // STUDENT STATISTICS
  // ======================================

  const maleStudents = students.filter(
    (student) =>
      String(student.Gender || "").toLowerCase() === "male"
  ).length;

  const femaleStudents = students.filter(
    (student) =>
      String(student.Gender || "").toLowerCase() === "female"
  ).length;

  const unassignedStudents = students.filter(
    (student) => !getStudentClassId(student)
  ).length;

  const assignedStudents =
    students.length - unassignedStudents;

  // ======================================
  // CLASS ANALYTICS
  // ======================================

  const classAnalytics = useMemo(() => {
    return classes.map((schoolClass) => {
      const classId =
        schoolClass.classID ?? schoolClass.ClassID;

      const count = students.filter(
        (student) =>
          Number(getStudentClassId(student)) === Number(classId)
      ).length;

      return {
        id: classId,
        name: schoolClass.ClassName || "Unnamed class",
        level: schoolClass.Level || "",
        count,
      };
    });
  }, [classes, students]);

  const maxClassCount = Math.max(
    1,
    ...classAnalytics.map((item) => item.count)
  );

  // ======================================
  // TEACHER SUBJECT ANALYTICS
  // ======================================

  const teacherAnalytics = useMemo(() => {
    const grouped = {};

    teachers.forEach((teacher) => {
      const subject = getTeacherSubject(teacher);

      grouped[subject] = (grouped[subject] || 0) + 1;
    });

    return Object.entries(grouped)
      .map(([subject, count]) => ({
        subject,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [teachers]);

  // ======================================
  // RECENT REGISTRATIONS
  // ======================================

  const recent = useMemo(() => {
    return [
      ...students.map((student) => ({
        kind: "Student",
        recordId: student.studentID,
        firstName: student.FirstName,
        lastName: student.LastName,
        date: student.created_at,
      })),

      ...teachers.map((teacher) => ({
        kind: "Teacher",
        recordId: teacher.teacherID,
        firstName: teacher.FirstName,
        lastName: teacher.LastName,
        date: teacher.created_at,
      })),
    ]
      .filter((record) => record.date)
      .sort(
        (a, b) =>
          new Date(b.date).getTime() -
          new Date(a.date).getTime()
      )
      .slice(0, 5);
  }, [students, teachers]);

  // ======================================
  // DASHBOARD STAT CARDS
  // ======================================

  const stats = [
    {
      icon: "students",
      value: loading ? "..." : students.length,
      label: "Total Students",
      color: "#1a6fc9",
    },
    {
      icon: "teachers",
      value: loading ? "..." : teachers.length,
      label: "Total Teachers",
      color: "#269b62",
    },
    {
      icon: "classes",
      value: loading ? "..." : classes.length,
      label: "Total Classes",
      color: "#d99a16",
    },
    {
      icon: "users",
      value: loading ? "..." : unassignedStudents,
      label: "Unassigned Students",
      color: "#d65b5b",
    },
  ];

  // ======================================
  // DATE
  // ======================================

  const today = new Date().toLocaleDateString(
    undefined,
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  // ======================================
  // RENDER DASHBOARD
  // ======================================

  return (
    <div className="btss-dashboard">

      {/* ==================================
          WELCOME SECTION
      ================================== */}

      <section className="dashboard-welcome">
        <div className="dashboard-welcome-content">
          <span className="dashboard-eyebrow">
            SCHOOL MANAGEMENT SYSTEM
          </span>

          <h2>Welcome to Bulinga TSS</h2>

          <p>
            Manage students, teachers, classes and school
            records from one central dashboard.
          </p>

          <div className="dashboard-date">
            <Icon name="calendar" />
            <span>{today}</span>
          </div>
        </div>

        <div className="dashboard-welcome-art">
          <div className="dashboard-art-circle">
            <Icon name="graduation-cap" />
          </div>

          <span>Learning Today, Leading Tomorrow</span>
        </div>
      </section>

      {/* ==================================
          SCHOOL OVERVIEW
      ================================== */}

      <div className="dashboard-section-heading">
        <div>
          <h3>School Overview</h3>
          <p>Summary of your school's current records</p>
        </div>

        <button
          type="button"
          className="dashboard-refresh"
          onClick={() => fetchDashboardData(true)}
          disabled={loading || refreshing}
        >
          <Icon name="refresh-cw" />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="dashboard-error" role="alert">
          <Icon name="alert-circle" />

          <span>{error}</span>

          <button
            type="button"
            onClick={() => fetchDashboardData(true)}
          >
            Try again
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <section className="dashboard-stats">
        {stats.map((stat) => (
          <div
            className="dashboard-stat-wrapper"
            key={stat.label}
          >
            <StatCard {...stat} />
          </div>
        ))}
      </section>

      {/* ==================================
          QUICK ACTIONS
      ================================== */}

      <section className="dashboard-actions-panel">
        <div className="dashboard-section-heading">
          <div>
            <h3>Quick Actions</h3>
            <p>
              Frequently used school management operations
            </p>
          </div>
        </div>

        <div className="dashboard-actions-grid">
          {[
            {
              title: "Register Student",
              description: "Add a new student record",
              icon: "user-plus",
              color: "blue",
              page: "students",
            },
            {
              title: "Register Teacher",
              description: "Add a teaching staff member",
              icon: "users",
              color: "green",
              page: "teachers",
            },
            {
              title: "Manage Classes",
              description: "Create and assign school classes",
              icon: "book-open",
              color: "orange",
              page: "classes",
            },
          ].map((action) => (
            <button
              type="button"
              className="dashboard-action-card"
              key={action.page}
              onClick={() => onNavigate(action.page)}
            >
              <span
                className={`dashboard-action-icon ${action.color}`}
              >
                <Icon name={action.icon} />
              </span>

              <span className="dashboard-action-text">
                <strong>{action.title}</strong>
                <small>{action.description}</small>
              </span>

              <Icon name="arrow-right" />
            </button>
          ))}
        </div>
      </section>

      {/* ==================================
          PROFESSIONAL SCHOOL ANALYTICS
      ================================== */}

      <section className="school-analytics">

        {/* Analytics heading */}

        <div className="analytics-heading">
          <div>
            <span className="analytics-eyebrow">
              PERFORMANCE INSIGHTS
            </span>

            <h3>School Analytics</h3>

            <p>
              Understand student enrollment and teaching
              staff distribution.
            </p>
          </div>

          <div className="analytics-live-indicator">
            <span />
            Live school data
          </div>
        </div>

        {/* Analytics overview cards */}

        <div className="analytics-overview-cards">

          <div className="analytics-mini-card">
            <div className="analytics-mini-icon blue">
              <Icon name="students" />
            </div>

            <div>
              <span>Total students</span>
              <strong>
                {students.length.toLocaleString()}
              </strong>
            </div>
          </div>

          <div className="analytics-mini-card">
            <div className="analytics-mini-icon purple">
              <Icon name="users" />
            </div>

            <div>
              <span>Male students</span>
              <strong>
                {maleStudents.toLocaleString()}
              </strong>
            </div>
          </div>

          <div className="analytics-mini-card">
            <div className="analytics-mini-icon pink">
              <Icon name="users" />
            </div>

            <div>
              <span>Female students</span>
              <strong>
                {femaleStudents.toLocaleString()}
              </strong>
            </div>
          </div>

          <div className="analytics-mini-card">
            <div className="analytics-mini-icon green">
              <Icon name="graduation-cap" />
            </div>

            <div>
              <span>Teaching staff</span>
              <strong>
                {teachers.length.toLocaleString()}
              </strong>
            </div>
          </div>

        </div>

        {/* Analytics cards grid */}

        <div className="analytics-main-grid">

          {/* ==================================
              GENDER DISTRIBUTION
          ================================== */}

          <article className="analytics-card gender-analytics-card">

            <div className="analytics-card-heading">
              <div>
                <h4>Gender Distribution</h4>
                <p>Student population by gender</p>
              </div>

              <span className="analytics-card-icon">
                <Icon name="users" />
              </span>
            </div>

            {loading ? (
              <div className="analytics-empty">
                Loading gender data...
              </div>
            ) : students.length === 0 ? (
              <div className="analytics-empty">
                No student records available yet.
              </div>
            ) : (
              <>
                <div className="gender-chart-layout">

                  <div
                    className="gender-donut"
                    style={{
                      "--male-share": `${
                        (maleStudents / students.length) * 100
                      }%`,
                    }}
                    role="img"
                    aria-label={`${maleStudents} male students and ${femaleStudents} female students`}
                  >
                    <div className="gender-donut-center">
                      <strong>{students.length}</strong>
                      <span>Students</span>
                    </div>
                  </div>

                  <div className="gender-legend">

                    <div className="gender-legend-item">
                      <span className="gender-dot male-dot" />

                      <div>
                        <span>Male</span>

                        <strong>{maleStudents}</strong>

                        <small>
                          {(
                            (maleStudents / students.length) * 100
                          ).toFixed(1)}%
                        </small>
                      </div>
                    </div>

                    <div className="gender-legend-item">
                      <span className="gender-dot female-dot" />

                      <div>
                        <span>Female</span>

                        <strong>{femaleStudents}</strong>

                        <small>
                          {(
                            (femaleStudents / students.length) * 100
                          ).toFixed(1)}%
                        </small>
                      </div>
                    </div>

                  </div>
                </div>

                <div className="analytics-card-footer">
                  <span>Recorded student population</span>
                  <strong>{students.length.toLocaleString()}</strong>
                </div>
              </>
            )}

          </article>

          {/* ==================================
              CLASS ENROLLMENT
          ================================== */}

          <article className="analytics-card enrollment-analytics-card">

            <div className="analytics-card-heading">
              <div>
                <h4>Class Enrollment</h4>
                <p>Students registered in each class</p>
              </div>

              <span className="analytics-card-icon">
                <Icon name="book-open" />
              </span>
            </div>

            {loading ? (
              <div className="analytics-empty">
                Loading class data...
              </div>
            ) : classAnalytics.length === 0 ? (
              <div className="analytics-empty">
                No classes have been registered yet.
              </div>
            ) : (
              <>
                <div className="enrollment-summary">

                  <div>
                    <strong>{classes.length}</strong>
                    <span>Active classes in records</span>
                  </div>

                  <div>
                    <strong>{assignedStudents}</strong>
                    <span>Assigned students</span>
                  </div>

                </div>

                <div className="enrollment-list">

                  {[...classAnalytics]
                    .sort((a, b) => b.count - a.count)
                    .map((item, index) => (
                      <div
                        className="enrollment-row"
                        key={item.id ?? item.name}
                      >
                        <div className="enrollment-rank">
                          {String(index + 1).padStart(2, "0")}
                        </div>

                        <div className="enrollment-details">

                          <div className="enrollment-label">
                            <strong>{item.name}</strong>
                            <span>{item.count} students</span>
                          </div>

                          <div className="enrollment-track">
                            <div
                              className="enrollment-fill"
                              style={{
                                width: `${
                                  (item.count / maxClassCount) * 100
                                }%`,
                              }}
                            />
                          </div>

                        </div>
                      </div>
                    ))}

                </div>
              </>
            )}

          </article>

          {/* ==================================
              TEACHERS BY SUBJECT
          ================================== */}

          <article className="analytics-card subject-analytics-card">

            <div className="analytics-card-heading">
              <div>
                <h4>Teaching Subjects</h4>
                <p>Teacher distribution by subject</p>
              </div>

              <span className="analytics-card-icon">
                <Icon name="graduation-cap" />
              </span>
            </div>

            {loading ? (
              <div className="analytics-empty">
                Loading teacher data...
              </div>
            ) : teacherAnalytics.length === 0 ? (
              <div className="analytics-empty">
                No teacher records available yet.
              </div>
            ) : (
              <>
                <div className="subject-total">
                  <strong>{teachers.length}</strong>
                  <span>Registered teachers</span>
                </div>

                <div className="subject-list">

                  {teacherAnalytics.map((item, index) => {
                    const percentage = teachers.length
                      ? (item.count / teachers.length) * 100
                      : 0;

                    return (
                      <div
                        className="subject-row"
                        key={item.subject}
                      >
                        <div className="subject-row-top">

                          <div>
                            <span
                              className={`subject-marker subject-marker-${index % 4}`}
                            />

                            <strong>{item.subject}</strong>
                          </div>

                          <span>
                            {item.count} teachers
                          </span>

                        </div>

                        <div className="subject-track">
                          <div
                            className={`subject-fill subject-fill-${index % 4}`}
                            style={{
                              width: `${percentage}%`,
                            }}
                          />
                        </div>

                        <small>
                          {percentage.toFixed(1)}% of teaching staff
                        </small>
                      </div>
                    );
                  })}

                </div>
              </>
            )}

          </article>

          {/* ==================================
              CLASS ASSIGNMENT STATUS
          ================================== */}

          <article className="analytics-card assignment-analytics-card">

            <div className="analytics-card-heading">
              <div>
                <h4>Class Assignment Status</h4>
                <p>Student class registration progress</p>
              </div>

              <span className="analytics-card-icon">
                <Icon name="check-circle" />
              </span>
            </div>

            {loading ? (
              <div className="analytics-empty">
                Loading assignment data...
              </div>
            ) : students.length === 0 ? (
              <div className="analytics-empty">
                No student records available yet.
              </div>
            ) : (
              <>
                <div className="assignment-progress-area">

                  <div className="assignment-progress-number">
                    <strong>
                      {(
                        (assignedStudents / students.length) * 100
                      ).toFixed(1)}%
                    </strong>

                    <span>
                      Students assigned to classes
                    </span>
                  </div>

                  <div className="assignment-track">
                    <div
                      className="assignment-fill"
                      style={{
                        width: `${
                          (assignedStudents / students.length) * 100
                        }%`,
                      }}
                    />
                  </div>

                </div>

                <div className="assignment-status-list">

                  <div>
                    <span className="assignment-status-dot assigned-dot" />
                    <span>Assigned to a class</span>
                    <strong>{assignedStudents}</strong>
                  </div>

                  <div>
                    <span className="assignment-status-dot unassigned-dot" />
                    <span>Not assigned</span>
                    <strong>{unassignedStudents}</strong>
                  </div>

                </div>

                <button
                  type="button"
                  className="analytics-action-link"
                  onClick={() => onNavigate("classes")}
                >
                  Review class assignments
                  <Icon name="arrow-right" />
                </button>
              </>
            )}

          </article>

        </div>
      </section>

      {/* ==================================
          RECENT REGISTRATIONS
      ================================== */}

      <section className="dashboard-content-panel">

        <div className="dashboard-panel-heading">
          <div>
            <h3>Recent Registrations</h3>
            <p>
              Latest registered students and teachers
            </p>
          </div>

          <Icon name="clock" />
        </div>

        {loading ? (
          <div className="dashboard-empty">
            Loading registrations...
          </div>
        ) : recent.length === 0 ? (
          <div className="dashboard-empty">
            No registrations found.
          </div>
        ) : (
          <div className="dashboard-recent-list">

            {recent.map((record) => (
              <div
                className="dashboard-recent-item"
                key={`${record.kind}-${record.recordId}`}
              >
                <div
                  className={`dashboard-recent-avatar ${record.kind.toLowerCase()}`}
                >
                  {record.firstName
                    ?.charAt(0)
                    ?.toUpperCase() || "?"}
                </div>

                <div className="dashboard-recent-info">
                  <strong>
                    {record.firstName} {record.lastName}
                  </strong>

                  <span>{fmt(record.date)}</span>
                </div>

                <span
                  className={`dashboard-record-tag ${record.kind.toLowerCase()}`}
                >
                  {record.kind}
                </span>
              </div>
            ))}

          </div>
        )}

      </section>

    </div>
  );
}
