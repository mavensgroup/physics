import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { COURSES } from "./courses/registry";
import { courseHref, homeHref, useRoute } from "./routing";
import { GlobalBar } from "./studio/Chrome";
import { CourseHubHome } from "./studio/CourseHubHome";
import { CoursePage } from "./studio/CoursePage";
import type { AnyMechanicsLab, CourseManifest } from "./studio/types";
import { Button } from "./studio/ui/Button";
import { ThemeProvider } from "./theme/ThemeProvider";

// The lab studio carries the maths typesetter, so it is only downloaded when a lab is opened.
const LabStudio = lazy(() => import("./studio/lab/LabStudio").then((m) => ({ default: m.LabStudio })));

const QuestionsPage = lazy(() =>
  import("./studio/questions/QuestionsPage").then((m) => ({ default: m.QuestionsPage })),
);

type LoadState =
  | { courseId: string; labs: ReadonlyArray<AnyMechanicsLab> }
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
  const lab = loaded && "labs" in loaded ? loaded.labs.find((l) => l.id === route.labId) : undefined;

  useEffect(() => {
    const page = lab?.title ?? (route.questionsId && "Practice questions");
    document.title = [page, course?.title, "Physics Courses"].filter(Boolean).join(" · ");
  }, [course, lab, route.questionsId]);

  if (!route.courseId && route.valid) return <CourseHubHome courses={COURSES} />;

  const unit = course?.units.find((u) => u.questions && u.questions.id === route.questionsId);
  if (course && unit?.questions) {
    return (
      <Suspense fallback={<main className="page message" aria-busy="true" />}>
        <QuestionsPage key={unit.questions.id} course={course} allCourses={COURSES} unit={unit} source={unit.questions} />
      </Suspense>
    );
  }

  let content: ReactNode;
  if (!course) content = <NotFound href={homeHref} label="See all courses" />;
  else if (route.questionsId) content = <NotFound href={courseHref(course.id)} label={`Go to ${course.title}`} />;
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
          labs={loaded.labs}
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
