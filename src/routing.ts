import { useEffect, useSyncExternalStore } from "react";

// Addresses look like  #/course/<course>/<lab>?tab=<tab>
//                  or  #/course/<course>/questions/<unit>
// Hash routing keeps the site a plain static folder that works from any path.

export interface Route {
  courseId?: string;
  labId?: string;
  questionsId?: string;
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
    return { courseId: parts[1], questionsId: parts[3], valid: true };
  }
  if (parts.length > 3) return { valid: false };
  return {
    courseId: parts[1],
    labId: parts[2],
    tab: new URLSearchParams(query).get("tab") ?? undefined,
    valid: true,
  };
}

const withTab = (path: string, tab?: string) => (tab ? `${path}?tab=${tab}` : path);

export const homeHref = "#/";
export const courseHref = (courseId: string, tab?: string) => withTab(`#/course/${courseId}`, tab);
export const labHref = (courseId: string, labId: string, tab?: string) =>
  withTab(`#/course/${courseId}/${labId}`, tab);

export const questionsHref = (courseId: string, questionsId: string) =>
  `#/course/${courseId}/questions/${questionsId}`;

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  useEffect(() => {
    void window.scrollTo({ top: 0, behavior: "instant" });
  }, [hash]);
  return parseRoute(hash);
}
