
import { useState } from "react";
import api from "../api.js";
import Icon from "./Icon.jsx";
import "./Login.css";

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login");

  const [Username, setUsername] = useState("");
  const [Password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setUsername("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    resetMessages();
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    resetMessages();

    if (!Username.trim() || !Password) {
      setError("Please enter your username and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        Username: Username.trim(),
        Password,
      });

      onLogin(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Login failed. Please check your credentials and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (loading) return;

    resetMessages();

    if (!Username.trim() || !Password || !confirmPassword) {
      setError("Please complete all registration fields.");
      return;
    }

    if (Username.trim().length < 3) {
      setError("Username must contain at least 3 characters.");
      return;
    }

    if (Password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (Password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/register-admin", {
        Username: Username.trim(),
        Password,
      });

      setSuccess(
        response.data?.message ||
          "Administrator account created successfully. You can now sign in."
      );

      setPassword("");
      setConfirmPassword("");
      setMode("login");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Administrator registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="btss-login">
      {/* LEFT BRANDING PANEL */}
      <section className="login-brand-panel">
        <div className="login-brand-content">
          <div className="login-school-brand">
            <div className="login-school-logo">
              <Icon name="graduation-cap" />
            </div>

            <div>
              <strong>BULINGA TSS</strong>
              <span>STUDENT MANAGEMENT SYSTEM</span>
            </div>
          </div>

          <div className="login-welcome">
            <span className="login-overline">
              WELCOME TO YOUR SCHOOL PORTAL
            </span>

            <h1>
              Empowering
              <br />
              Education Through
              <br />
              <span>Technology.</span>
            </h1>

            <p>
              A centralized platform for managing students,
              teachers, classes and school information
              efficiently.
            </p>
          </div>

          <div className="login-feature-list">
            <div className="login-feature">
              <span><Icon name="users" /></span>
              <div>
                <strong>Student Management</strong>
                <small>Organize and manage student records.</small>
              </div>
            </div>

            <div className="login-feature">
              <span><Icon name="graduation-cap" /></span>
              <div>
                <strong>Teacher Management</strong>
                <small>Manage teaching staff information.</small>
              </div>
            </div>

            <div className="login-feature">
              <span><Icon name="book-open" /></span>
              <div>
                <strong>Class Management</strong>
                <small>Organize classes and assignments.</small>
              </div>
            </div>
          </div>

          <div className="login-brand-footer">
            <span>Learning Today, Leading Tomorrow</span>
            <span>Bulinga Technical Secondary School</span>
          </div>
        </div>
      </section>

      {/* RIGHT FORM PANEL */}
      <section className="login-form-panel">
        <div className="login-form-container">
          <div className="login-mobile-brand">
            <div className="login-school-logo">
              <Icon name="graduation-cap" />
            </div>
            <strong>Bulinga TSS</strong>
          </div>

          <div className="login-form-heading">
            <span className="login-form-overline">
              {mode === "login" ? "ACCOUNT ACCESS" : "ADMINISTRATOR SETUP"}
            </span>

            <h2>
              {mode === "login"
                ? "Welcome back!"
                : "Create Administrator"}
            </h2>

            <p>
              {mode === "login"
                ? "Enter your account details to access the school management dashboard."
                : "Create an administrator account to manage the school system."}
            </p>
          </div>

          <form
            onSubmit={mode === "login" ? handleLogin : handleRegister}
            className="login-form"
          >
            {/* USERNAME */}
            <div className="login-field">
              <label htmlFor="login-username">Username</label>

              <div className="login-input-wrapper">
                <span className="login-input-icon">
                  <Icon name="user" />
                </span>

                <input
                  id="login-username"
                  type="text"
                  placeholder="Enter your username"
                  value={Username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    resetMessages();
                  }}
                  autoComplete="username"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className="login-field">
              <label htmlFor="login-password">Password</label>

              <div className="login-input-wrapper">
                <span className="login-input-icon">
                  <Icon name="lock" />
                </span>

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={Password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    resetMessages();
                  }}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  disabled={loading}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* CONFIRM PASSWORD */}
            {mode === "register" && (
              <div className="login-field">
                <label htmlFor="confirm-password">
                  Confirm Password
                </label>

                <div className="login-input-wrapper">
                  <span className="login-input-icon">
                    <Icon name="lock" />
                  </span>

                  <input
                    id="confirm-password"
                    type="password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      resetMessages();
                    }}
                    autoComplete="new-password"
                    required
                    disabled={loading}
                  />
                </div>
              </div>
            )}

            {/* FEEDBACK */}
            {error && (
              <div className="login-error" role="alert">
                <Icon name="alert-circle" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="login-success" role="status">
                <Icon name="check-circle" />
                <span>{success}</span>
              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              className="login-submit-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="login-spinner" />
                  {mode === "login"
                    ? "Signing in..."
                    : "Creating account..."}
                </>
              ) : (
                <>
                  {mode === "login"
                    ? "Sign In"
                    : "Create Administrator"}
                  <Icon name="arrow-right" />
                </>
              )}
            </button>
          </form>

          {/* SWITCH FORM */}
          <div className="login-register-switch">
            {mode === "login" ? (
              <p>
                First-time setup?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  disabled={loading}
                >
                  Register Administrator
                </button>
              </p>
            ) : (
              <p>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  disabled={loading}
                >
                  Back to Sign In
                </button>
              </p>
            )}
          </div>

          <div className="login-security-note">
            <Icon name="shield-check" />
            <span>
              Secure access for authorized school personnel.
            </span>
          </div>

          <div className="login-bottom-footer">
            <span>© {new Date().getFullYear()} Bulinga TSS</span>
            <span>School Management System</span>
          </div>
        </div>
      </section>
    </main>
  );
}
