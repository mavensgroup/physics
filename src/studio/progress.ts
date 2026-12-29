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

/** One committed or pending prediction. */
export interface Answer {
  choiceId: string;
  committed: boolean;
  /** False from committing until the student has been to the simulation, or asks for the explanation. */
  explained?: boolean;
}

export interface LogEntry {
  /** ISO date and time. */
  at: string;
  summary: string;
  detail: string;
}

/** Everything a student has done in one lab. */
export interface LabRecord {
  answers: Readonly<Record<string, Answer>>;
  entries: ReadonlyArray<LogEntry>;
}

export const EMPTY_RECORD: LabRecord = { answers: {}, entries: [] };

const LAB_PREFIX = "course-hub:lab:";
export const labRecordKey = (courseId: string, labId: string) => `${LAB_PREFIX}${courseId}/${labId}`;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

export function loadLabRecord(key: string): LabRecord {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
    if (!isObject(parsed)) return EMPTY_RECORD;
    const answers: Record<string, Answer> = {};
    if (isObject(parsed.answers)) {
      for (const [id, a] of Object.entries(parsed.answers)) {
        if (isObject(a) && typeof a.choiceId === "string") {
          answers[id] = {
            choiceId: a.choiceId,
            committed: a.committed === true,
            // Work saved before this was recorded had its explanation at once
            ...(a.explained === false && { explained: false }),
          };
        }
      }
    }
    const entries = Array.isArray(parsed.entries)
      ? parsed.entries.filter(
          (e): e is LogEntry =>
            isObject(e) &&
            typeof e.at === "string" &&
            typeof e.summary === "string" &&
            typeof e.detail === "string",
        )
      : [];
    return { answers, entries };
  } catch {
    return EMPTY_RECORD;
  }
}

/** Returns false when the browser refuses to store it (private mode, or storage is full). */
export function saveLabRecord(key: string, record: LabRecord): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function clearLab(courseId: string, labId: string): void {
  try {
    window.localStorage.removeItem(labRecordKey(courseId, labId));
    const rest = [...loadCompletedKeys()].filter((k) => k !== `${courseId}:${labId}`);
    window.localStorage.setItem(COMPLETED_KEY, JSON.stringify(rest));
  } catch {
    // Nothing was stored, so there is nothing to clear
  }
}

const ATTEMPTS_PREFIX = "course-hub:attempts:";
export const attemptsKey = (courseId: string, unitId: string) => `${ATTEMPTS_PREFIX}${courseId}/${unitId}`;

/** What a student has written under one unit's practice questions, by the question's title. */
export type Attempts = Readonly<Record<string, string>>;

export function loadAttempts(key: string): Attempts {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
    if (!isObject(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((e): e is [string, string] => typeof e[1] === "string"));
  } catch {
    return {};
  }
}

/** Returns false when the browser refuses to store it. */
export function saveAttempts(key: string, attempts: Attempts): boolean {
  try {
    if (Object.keys(attempts).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(attempts));
    return true;
  } catch {
    return false;
  }
}

/** Removes every trace of the student: all labs and practice questions, progress marks, name and roll number. */
export function clearAllWork(): void {
  try {
    const keys = Object.keys(window.localStorage).filter((k) => k.startsWith(LAB_PREFIX) || k.startsWith(ATTEMPTS_PREFIX));
    for (const k of [...keys, PROFILE_KEY, COMPLETED_KEY]) window.localStorage.removeItem(k);
  } catch {
    // Nothing was stored, so there is nothing to clear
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
