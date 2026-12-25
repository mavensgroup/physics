// Lightweight localStorage persistence for student profile & local progress badges.
// Runs 100% in the browser — zero backend, zero accounts, zero maintenance.

const PROFILE_KEY = "course-hub:student-profile";
const COMPLETED_KEY = "course-hub:completed-items";

export interface StudentProfile {
  name: string;
  rollNo: string;
}

export function loadStudentProfile(): StudentProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return { name: "", rollNo: "" };
    const parsed = JSON.parse(raw) as Partial<StudentProfile>;
    return { name: String(parsed.name ?? ""), rollNo: String(parsed.rollNo ?? "") };
  } catch {
    return { name: "", rollNo: "" };
  }
}

export function saveStudentProfile(profile: StudentProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function loadCompletedKeys(): Set<string> {
  try {
    const raw = window.localStorage.getItem(COMPLETED_KEY);
    if (!raw) return new Set();
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list) ? new Set(list.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function markCompleted(courseId: string, labId: string): Set<string> {
  const next = loadCompletedKeys();
  next.add(`${courseId}:${labId}`);
  try {
    window.localStorage.setItem(COMPLETED_KEY, JSON.stringify([...next]));
  } catch {
    // Ignore storage errors
  }
  return next;
}
