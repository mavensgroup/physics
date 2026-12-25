import { useEffect, useState } from "react";
import { COURSES } from "./courses/registry";
import { CourseHubHome } from "./studio/CourseHubHome";
import { CoursePage } from "./studio/CoursePage";
import { LabStudio } from "./studio/LabStudio";
import type { AnyMechanicsLab } from "./studio/types";
import { ThemeProvider } from "./theme/ThemeProvider";

interface ParsedRoute {
  courseId?: string;
  labId?: string;
}

function parseHashRoute(): ParsedRoute {
  const clean = window.location.hash.replace(/^#\/?/, "").trim();
  if (!clean) return {};
  const parts = clean.split("/").filter(Boolean);
  if (parts[0] === "course" && parts[1]) {
    return { courseId: parts[1], labId: parts[2] };
  }
  return {};
}

function Router() {
  const [route, setRoute] = useState<ParsedRoute>(parseHashRoute);
  const [loadedCourseId, setLoadedCourseId] = useState<string | null>(null);
  const [courseLabs, setCourseLabs] = useState<ReadonlyArray<AnyMechanicsLab>>([]);

  useEffect(() => {
    const sync = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const currentCourse = COURSES.find((c) => c.id === route.courseId);

  // Per-course lazy loading: students only download the labs for the course they open
  useEffect(() => {
    if (!currentCourse) return;
    if (loadedCourseId === currentCourse.id) return;
    let cancelled = false;
    currentCourse.loadLabs().then((labs) => {
      if (cancelled) return;
      setCourseLabs(labs);
      setLoadedCourseId(currentCourse.id);
    });
    return () => {
      cancelled = true;
    };
  }, [currentCourse, loadedCourseId]);

  const currentLab =
    currentCourse && loadedCourseId === currentCourse.id
      ? courseLabs.find((l) => l.id === route.labId)
      : undefined;

  useEffect(() => {
    if (currentCourse && currentLab) {
      document.title = `${currentLab.title} · ${currentCourse.title}`;
    } else if (currentCourse) {
      document.title = `${currentCourse.title} · Teaching Hub`;
    } else {
      document.title = "Physics Teaching Hub · SRMIST";
    }
  }, [currentCourse, currentLab]);

  if (!currentCourse) {
    return <CourseHubHome courses={COURSES} />;
  }

  if (loadedCourseId !== currentCourse.id) {
    return (
      <main className="st-home">
        <p className="st-eyebrow">Loading {currentCourse.title}…</p>
      </main>
    );
  }

  if (currentLab) {
    return (
      <LabStudio
        key={`${currentCourse.id}:${currentLab.id}`}
        course={currentCourse}
        allCourses={COURSES}
        lab={currentLab}
      />
    );
  }

  return <CoursePage course={currentCourse} allCourses={COURSES} labs={courseLabs} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <Router />
    </ThemeProvider>
  );
}
