import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { COURSES } from "./courses";
import { courseHref, homeHref, useRoute } from "./routing";
import { GlobalBar } from "./studio/Chrome";
import { CoursePage } from "./studio/CoursePage";
import type { CourseLabs, CourseManifest } from "./studio/types";
import { Button } from "./studio/ui/Button";
import { ThemeProvider } from "./theme/ThemeProvider";

// The lab studio carries the maths typesetter, so it is only downloaded when a lab is opened.
const LabStudio = lazy(() => import("./studio/lab/LabStudio").then((m) => ({ default: m.LabStudio })));

const QuestionsPage = lazy(() =>
  import("./studio/questions/QuestionsPage").then((m) => ({ default: m.QuestionsPage })),
);

const ClassPage = lazy(() => import("./studio/class/ClassPage").then((m) => ({ default: m.ClassPage })));

const NotesPage = lazy(() => import("./studio/notes/NotesPage").then((m) => ({ default: m.NotesPage })));

type LoadState =
  | { courseId: string; labs: CourseLabs }
  | { courseId: string; failed: true }
  | null;

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="page message">
      <h1>{title}</h1>
      {children}
    </main>
  );
}

function LoadFailed() {
  return (
    <Message title="This page didn’t load">
      <p>Check your connection, then try again.</p>
      <Button variant="filled" onClick={() => window.location.reload()}>
        Reload
      </Button>
    </Message>
  );
}

function NotFound({ href, label }: { href: string; label: string }) {
  return (
    <Message title="Page not found">
      <p>
        The address doesn’t match anything here.{" "}
        <a className="link" href={href}>
          {label}
        </a>
      </p>
    </Message>
  );
}

/** The root of the site has no page of its own. While developing, it opens the first course. */
function ToAllCourses() {
  useEffect(() => {
    const first = COURSES[0];
    window.location.replace(import.meta.env.DEV && first ? courseHref(first.id) : homeHref);
  }, []);
  return (
    <Message title="Physics Courses">
      <p>
        <a className="link" href={homeHref}>See all courses</a>
      </p>
    </Message>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  // Going to another page is a fresh start
  private readonly reset = () => this.setState({ failed: false });
  componentDidMount() {
    window.addEventListener("hashchange", this.reset);
  }
  componentWillUnmount() {
    window.removeEventListener("hashchange", this.reset);
  }
  render() {
    return this.state.failed ? <LoadFailed /> : this.props.children;
  }
}

function useCourseLabs(course: CourseManifest | undefined): LoadState {
  const [state, setState] = useState<LoadState>(null);
  useEffect(() => {
    if (!course) return;
    let cancelled = false;
    course.loadLabs().then(
      (labs) => !cancelled && setState({ courseId: course.id, labs }),
      () => !cancelled && setState({ courseId: course.id, failed: true }),
    );
    return () => {
      cancelled = true;
    };
  }, [course]);
  return state?.courseId === course?.id ? state : null;
}

function CurrentPage() {
  const route = useRoute();
  const course = COURSES.find((c) => c.id === route.courseId);
  const loaded = useCourseLabs(course);
  const lab = loaded && "labs" in loaded ? loaded.labs.all.find((l) => l.id === route.labId) : undefined;

  useEffect(() => {
    const page = lab?.title ?? (route.questionsId ? "Practice questions" : route.classId ? "In class" : route.chapter && `Chapter ${route.chapter}`);
    document.title = [page, course?.title, "Physics Courses"].filter(Boolean).join(" · ");
  }, [course, lab, route.questionsId, route.classId, route.chapter]);

  if (!route.courseId && route.valid) return <ToAllCourses />;

  const unit = course?.units.find((u) => u.loadQuestions && u.id === route.questionsId);
  if (course && unit?.loadQuestions) {
    return (
      <Suspense fallback={<main className="page message" aria-busy="true" />}>
        <QuestionsPage key={unit.id} course={course} allCourses={COURSES} unit={unit} load={unit.loadQuestions} />
      </Suspense>
    );
  }

  const met = course?.units.find((u) => u.inClass && u.id === route.classId);
  if (course && met?.inClass) {
    return (
      <Suspense fallback={<main className="page message" aria-busy="true" />}>
        <ClassPage key={met.id} course={course} allCourses={COURSES} unit={met} ask={met.inClass} />
      </Suspense>
    );
  }

  const chapter = route.chapter === undefined ? undefined : course?.chapters.get(route.chapter);
  if (course && chapter && route.chapter !== undefined) {
    return (
      <Suspense fallback={<main className="page message" aria-busy="true" />}>
        <NotesPage key={route.chapter} course={course} allCourses={COURSES} chapter={route.chapter} load={chapter} />
      </Suspense>
    );
  }

  let content: ReactNode;
  if (!course) content = <NotFound href={homeHref} label="See all courses" />;
  else if (route.questionsId || route.classId || route.chapter !== undefined) content = <NotFound href={courseHref(course.id)} label={`Go to ${course.title}`} />;
  else if (!loaded) content = <main className="page message" aria-busy="true" />;
  else if ("failed" in loaded) content = <LoadFailed />;
  else if (!route.labId) return <CoursePage course={course} allCourses={COURSES} labs={loaded.labs} tab={route.tab} />;
  else if (!lab) content = <NotFound href={courseHref(course.id)} label={`Go to ${course.title}`} />;
  else
    return (
      <Suspense fallback={<main className="page message" aria-busy="true" />}>
        <LabStudio
          key={`${course.id}/${lab.id}`}
          course={course}
          allCourses={COURSES}
          labs={loaded.labs.all}
          lab={lab}
          tab={route.tab}
        />
      </Suspense>
    );

  return (
    <>
      <GlobalBar courses={COURSES} currentCourse={course} />
      {content}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <CurrentPage />
      </ErrorBoundary>
    </ThemeProvider>
  );
}
