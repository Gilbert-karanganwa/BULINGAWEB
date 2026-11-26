
import { useEffect, useState } from "react";
import "./SettingsPage.css";

const PROFILE_IMAGE_KEY = "btss_admin_profile_image";
const SETTINGS_KEY = "btss-system-settings";

const DEFAULT_SETTINGS = {
  schoolName: "Bulinga Technical Secondary School",
  schoolEmail: "",
  schoolPhone: "",
  schoolAddress: "",
  academicYear: "2026",
  currentTerm: "Term 1",
  language: "English",
  dateFormat: "DD/MM/YYYY",
};

export default function SettingsPage({ user }) {
  const username = user?.Username || user?.username || "Administrator";

  const initials = username
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState("profile");
  const [message, setMessage] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [pendingImage, setPendingImage] = useState("");
  const [imageError, setImageError] = useState("");

  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      const savedImage = localStorage.getItem(PROFILE_IMAGE_KEY);

      if (savedSettings) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...JSON.parse(savedSettings),
        });
      }

      if (savedImage) {
        setProfileImage(savedImage);
      }
    } catch (error) {
      console.error("Unable to load settings:", error);
      setMessage("Unable to load saved settings.");
    }
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setSettings((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    setImageError("");
    setPendingImage("");

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setImageError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      setImageError("Image must be smaller than 1.5 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setPendingImage(reader.result);
    };

    reader.onerror = () => {
      setImageError("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
  };

  const handleSaveProfileImage = () => {
    if (!pendingImage) {
      setImageError("Please select an image first.");
      return;
    }

    try {
      localStorage.setItem(PROFILE_IMAGE_KEY, pendingImage);

      setProfileImage(pendingImage);
      setPendingImage("");
      setImageError("");

      window.dispatchEvent(
        new Event("btss-profile-image-updated")
      );

      setMessage("Administrator profile picture saved successfully.");
    } catch (error) {
      console.error("Unable to save profile image:", error);
      setImageError(
        "Unable to save this image. Try a smaller image."
      );
    }
  };

  const handleRemoveProfileImage = () => {
    const confirmed = window.confirm(
      "Are you sure you want to remove your profile picture?"
    );

    if (!confirmed) return;

    localStorage.removeItem(PROFILE_IMAGE_KEY);

    setProfileImage("");
    setPendingImage("");
    setImageError("");

    window.dispatchEvent(
      new Event("btss-profile-image-updated")
    );

    setMessage("Profile picture removed successfully.");
  };

  const handleSaveSettings = (event) => {
    event.preventDefault();

    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify(settings)
      );

      setMessage("Settings saved successfully.");
    } catch (error) {
      console.error("Unable to save settings:", error);
      setMessage("Unable to save settings.");
    }
  };

  const handleReset = () => {
    const confirmed = window.confirm(
      "Restore all school settings to their default values?"
    );

    if (!confirmed) return;

    setSettings(DEFAULT_SETTINGS);

    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify(DEFAULT_SETTINGS)
    );

    setMessage("Default settings restored.");
  };

  const displayedImage = pendingImage || profileImage;

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <h2>System Settings</h2>
          <p>
            Manage your administrator profile and school preferences.
          </p>
        </div>

        <div className="settings-heading-icon">⚙</div>
      </div>

      {message && (
        <div className="settings-message">
          <span>✓</span>
          {message}
        </div>
      )}

      <div className="settings-layout">
        <aside className="settings-sidebar">
          <h3>Settings Menu</h3>

          <button
            type="button"
            className={activeTab === "profile" ? "active" : ""}
            onClick={() => setActiveTab("profile")}
          >
            <span>👤</span>
            Administrator Profile
          </button>

          <button
            type="button"
            className={activeTab === "school" ? "active" : ""}
            onClick={() => setActiveTab("school")}
          >
            <span>🏫</span>
            School Profile
          </button>

          <button
            type="button"
            className={activeTab === "academic" ? "active" : ""}
            onClick={() => setActiveTab("academic")}
          >
            <span>📅</span>
            Academic Settings
          </button>

          <button
            type="button"
            className={activeTab === "preferences" ? "active" : ""}
            onClick={() => setActiveTab("preferences")}
          >
            <span>⚙</span>
            Preferences
          </button>
        </aside>

        <div className="settings-content">
          {activeTab === "profile" && (
            <section>
              <div className="settings-section-title">
                <h3>Administrator Profile</h3>
                <p>
                  Manage the profile picture displayed on your dashboard.
                </p>
              </div>

              <div className="admin-profile">
                <div className="admin-profile-preview">
                  {displayedImage ? (
                    <img
                      src={displayedImage}
                      alt="Administrator profile preview"
                    />
                  ) : (
                    <span>{initials || "A"}</span>
                  )}
                </div>

                <div className="admin-profile-info">
                  <h3>{username}</h3>
                  <p>System Administrator</p>
                  <span className="profile-status">
                    Dashboard profile
                  </span>
                </div>
              </div>

              <div className="profile-upload">
                <label htmlFor="admin-profile-image">
                  Choose Profile Picture
                </label>

                <input
                  id="admin-profile-image"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />

                <p>
                  Select an image from your computer. Maximum size: 1.5 MB.
                </p>

                {imageError && (
                  <p className="settings-error">{imageError}</p>
                )}
              </div>

              <div className="settings-actions">
                {profileImage && (
                  <button
                    type="button"
                    className="settings-reset-btn"
                    onClick={handleRemoveProfileImage}
                  >
                    Remove Picture
                  </button>
                )}

                <button
                  type="button"
                  className="settings-save-btn"
                  onClick={handleSaveProfileImage}
                  disabled={!pendingImage}
                >
                  Save Profile Picture
                </button>
              </div>
            </section>
          )}

          {activeTab === "school" && (
            <form onSubmit={handleSaveSettings}>
              <div className="settings-section-title">
                <h3>School Profile</h3>
                <p>
                  Update the official information of your school.
                </p>
              </div>

              <div className="settings-form-grid">
                <div className="settings-field full">
                  <label>School Name</label>
                  <input
                    name="schoolName"
                    value={settings.schoolName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="settings-field">
                  <label>School Email</label>
                  <input
                    type="email"
                    name="schoolEmail"
                    value={settings.schoolEmail}
                    onChange={handleChange}
                    placeholder="school@example.com"
                  />
                </div>

                <div className="settings-field">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    name="schoolPhone"
                    value={settings.schoolPhone}
                    onChange={handleChange}
                    placeholder="+250..."
                  />
                </div>

                <div className="settings-field full">
                  <label>School Address</label>
                  <textarea
                    name="schoolAddress"
                    value={settings.schoolAddress}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Enter school location"
                  />
                </div>
              </div>

              <div className="settings-actions">
                <button
                  type="submit"
                  className="settings-save-btn"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {activeTab === "academic" && (
            <form onSubmit={handleSaveSettings}>
              <div className="settings-section-title">
                <h3>Academic Settings</h3>
                <p>Configure the current academic period.</p>
              </div>

              <div className="settings-form-grid">
                <div className="settings-field">
                  <label>Academic Year</label>
                  <input
                    name="academicYear"
                    value={settings.academicYear}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="settings-field">
                  <label>Current Term</label>
                  <select
                    name="currentTerm"
                    value={settings.currentTerm}
                    onChange={handleChange}
                  >
                    <option>Term 1</option>
                    <option>Term 2</option>
                    <option>Term 3</option>
                  </select>
                </div>
              </div>

              <div className="settings-actions">
                <button
                  type="submit"
                  className="settings-save-btn"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {activeTab === "preferences" && (
            <form onSubmit={handleSaveSettings}>
              <div className="settings-section-title">
                <h3>System Preferences</h3>
                <p>
                  Choose how information is displayed in the system.
                </p>
              </div>

              <div className="settings-form-grid">
                <div className="settings-field">
                  <label>System Language</label>
                  <select
                    name="language"
                    value={settings.language}
                    onChange={handleChange}
                  >
                    <option>English</option>
                    <option>Kinyarwanda</option>
                    <option>French</option>
                  </select>
                </div>

                <div className="settings-field">
                  <label>Date Format</label>
                  <select
                    name="dateFormat"
                    value={settings.dateFormat}
                    onChange={handleChange}
                  >
                    <option>DD/MM/YYYY</option>
                    <option>MM/DD/YYYY</option>
                    <option>YYYY-MM-DD</option>
                  </select>
                </div>
              </div>

              <div className="settings-actions">
                <button
                  type="button"
                  className="settings-reset-btn"
                  onClick={handleReset}
                >
                  Reset Defaults
                </button>

                <button
                  type="submit"
                  className="settings-save-btn"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
