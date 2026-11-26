
import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";

const PROFILE_IMAGE_KEY = "btss_admin_profile_image";

export default function Topbar({ onToggle, user }) {
  const username = user?.Username || user?.username || "User";

  const initials = username
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const [profileImage, setProfileImage] = useState("");

  useEffect(() => {
    const loadProfileImage = () => {
      setProfileImage(
        localStorage.getItem(PROFILE_IMAGE_KEY) || ""
      );
    };

    loadProfileImage();

    window.addEventListener(
      "btss-profile-image-updated",
      loadProfileImage
    );

    window.addEventListener("storage", loadProfileImage);

    return () => {
      window.removeEventListener(
        "btss-profile-image-updated",
        loadProfileImage
      );

      window.removeEventListener("storage", loadProfileImage);
    };
  }, []);

  return (
    <header className="top">
      <button
        type="button"
        className="burger"
        aria-label="Toggle menu"
        onClick={onToggle}
      >
        <Icon name="menu" />
      </button>

      <h1>Bulinga Technical Secondary School</h1>

      <div className="user">
        {profileImage ? (
          <img
            className="avatar avatar-image"
            src={profileImage}
            alt={`${username} profile`}
          />
        ) : (
          <span className="avatar">
            {initials || "U"}
          </span>
        )}

        <div className="user-info">
          <span className="user-name">{username}</span>
        </div>
      </div>
    </header>
  );
}
