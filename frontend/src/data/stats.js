
export const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "students", label: "Students" },
  { key: "teachers", label: "Teachers" },
  { key: "classes", label: "Classes" },
  { key: "settings", label: "Settings" },
];

// Available classes for student registration.
export const CLASSES = ["level3", "level4", "level5"].flatMap(
  (level) =>
    ["A"].map((section) => ({
      label: `${level} ${section}`,
    }))
);

// Kept for compatibility with SchoolContext.
export const BASE_COUNTS = {
  students: 0,
  teachers: 0,
};

// Available teacher trades.
export const Trade = [
  "SOFTWARE DEVELOPMENT",
  "COMPUTER SYSTEM AND ARCHITECTURE",
  "NETWORK AND INTERNET TECHNOLOGY",
];

// Available teacher qualifications.
export const QUALIFICATIONS = [
  "Diploma (A1)",
  "Bachelor's degree",
  "Master's degree",
  "Other",
];
