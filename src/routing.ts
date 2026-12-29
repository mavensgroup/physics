import { useEffect, useSyncExternalStore } from "react";

// Addresses look like  #/course/<course>/<lab>?tab=<tab>
//                  or  #/course/<course>/questions/<unit>?at=<question>
//                  or  #/course/<course>/notes/<chapter>?at=<label>
//                  or  #/course/<course>/class/<unit>
// Hash routing keeps the site a plain static folder that works from any path.

export interface Route {
  courseId?: string;
  labId?: string;
  questionsId?: string;
  /** The unit whose question for class is asked for. */
  classId?: string;
  chapter?: number;
  /** The place on the page that the address points to. */
  at?: string;
  tab?: string;
  /** False when the address does not match any known pattern. */
  valid: boolean;
}

function parseRoute(hash: string): Route {
  const [path = "", query = ""] = hash.replace(/^#\/?/, "").split("?");
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return { valid: true };
  if (parts[0] !== "course" || !parts[1]) return { valid: false };
  if (parts[2] === "questions" && parts.length === 4) {
    const at = new URLSearchParams(query).get("at") ?? undefined;
    return { courseId: parts[1], questionsId: parts[3], at, valid: true };
  }
  if (parts[2] === "notes" && parts.length === 4) {
    const at = new URLSearchParams(query).get("at") ?? undefined;
    return { courseId: parts[1], chapter: Number(parts[3]), at, valid: true };
  }
  if (parts[2] === "class" && parts.length === 4) return { courseId: parts[1], classId: parts[3], valid: true };
  if (parts.length > 3) return { valid: false };
  return {
    courseId: parts[1],
    labId: parts[2],
    tab: new URLSearchParams(query).get("tab") ?? undefined,
    valid: true,
  };
}

const withTab = (path: string, tab?: string) => (tab ? `${path}?tab=${tab}` : path);

/** The list of all courses is on the group's own site. This site has only the courses themselves. */
export const homeHref = "https://mavens-group.github.io/lectures/";
export const courseHref = (courseId: string, tab?: string) => withTab(`#/course/${courseId}`, tab);
export const labHref = (courseId: string, labId: string, tab?: string) =>
  withTab(`#/course/${courseId}/${labId}`, tab);

const withPlace = (path: string, at?: string) => (at ? `${path}?at=${encodeURIComponent(at)}` : path);

export const questionsHref = (courseId: string, questionsId: string, at?: string) =>
  withPlace(`#/course/${courseId}/questions/${questionsId}`, at);

export const classHref = (courseId: string, unitId: string) => `#/course/${courseId}/class/${unitId}`;

// Going back, by the browser or by the page's own Back link, returns to the place that was left;
// going anywhere else starts at the top. Positions are kept until the page closes.
const scrollPositions = new Map<string, number>();
const lastCoursePage = new Map<string, string>();
let arriveAt = 0;
let returning = false;

// The root has two addresses, with and without "#/"
const addressOf = (hash: string) => hash || "#/";
const isCoursePage = (r: Route) => Boolean(r.valid && r.courseId && !r.labId && !r.questionsId && !r.classId && r.chapter === undefined);

/** The course page as it was last seen, on the same tab. */
export const backToCourseHref = (courseId: string) => lastCoursePage.get(courseId) ?? courseHref(courseId);

function isGoingUp(from: Route, to: Route): boolean {
  if (!to.courseId) return to.valid && Boolean(from.courseId);
  return isCoursePage(to) && !isCoursePage(from) && from.courseId === to.courseId;
}

// The browser would restore its own position before the new page is drawn
window.history.scrollRestoration = "manual";
window.history.replaceState({ visited: true }, "");

// Added on load, so it runs while the old page is still on screen
window.addEventListener("hashchange", (e) => {
  const oldHash = addressOf(new URL(e.oldURL).hash);
  const newHash = addressOf(window.location.hash);
  const from = parseRoute(oldHash);
  scrollPositions.set(oldHash, window.scrollY);
  if (from.courseId && isCoursePage(from)) lastCoursePage.set(from.courseId, oldHash);

  const visited = Boolean((window.history.state as { visited?: boolean } | null)?.visited);
  returning = visited || isGoingUp(from, parseRoute(newHash));
  arriveAt = returning ? (scrollPositions.get(newHash) ?? 0) : 0;
  window.history.replaceState({ visited: true }, "");
});

export const notesHref = (courseId: string, chapter: number, at?: string) =>
  withPlace(`#/course/${courseId}/notes/${chapter}`, at);

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/** Scrolls to where this address leads. Pages that load their content late call it again when it is there. */
export function settle(): void {
  const { at } = parseRoute(window.location.hash);
  const target = !returning && at ? document.getElementById(at) : null;
  if (target) target.scrollIntoView({ behavior: "instant" });
  else window.scrollTo({ top: arriveAt, behavior: "instant" });
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  useEffect(settle, [hash]);
  return parseRoute(hash);
}
