import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { BASE_COUNTS, CLASSES } from "../data/stats.js";

const SchoolContext = createContext(null);
const STORAGE_KEY = "bulinga-tss-records";

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { students: d.students || [], teachers: d.teachers || [] };
    }
  } catch {
    /* ignore corrupted storage */
  }
  return { students: [], teachers: [] };
}

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function SchoolProvider({ children }) {
  const [data, setData] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* storage unavailable */
    }
  }, [data]);

  const value = useMemo(
    () => ({
      students: data.students,
      teachers: data.teachers,
      totals: {
        students: BASE_COUNTS.students + data.students.length,
        teachers: BASE_COUNTS.teachers + data.teachers.length,
        classes: CLASSES.length,
      },
      addStudent: (s) =>
        setData((d) => ({
          ...d,
          students: [
            { ...s, id: makeId(), regNo: `STU-${String(Date.now()).slice(-6)}`, createdAt: Date.now() },
            ...d.students,
          ],
        })),
      addTeacher: (t) =>
        setData((d) => ({
          ...d,
          teachers: [
            { ...t, id: makeId(), regNo: `TCH-${String(Date.now()).slice(-6)}`, createdAt: Date.now() },
            ...d.teachers,
          ],
        })),
      removeStudent: (id) => setData((d) => ({ ...d, students: d.students.filter((x) => x.id !== id) })),
      removeTeacher: (id) => setData((d) => ({ ...d, teachers: d.teachers.filter((x) => x.id !== id) })),
    }),
    [data]
  );

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
}

export function useSchool() {
  return useContext(SchoolContext);
}
