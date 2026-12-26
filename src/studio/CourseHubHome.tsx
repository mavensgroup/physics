import { GlobalBar } from "./Chrome";
import { CourseCard } from "./CourseCard";
import { loadCompletedKeys } from "./progress";
import type { CourseManifest } from "./types";
import { GroupLogo } from "./ui/GroupLogo";

export function CourseHubHome({ courses }: { courses: ReadonlyArray<CourseManifest> }) {
  const completed = [...loadCompletedKeys()];

  return (
    <div className="home">
      <GlobalBar courses={courses} />
      <main className="page">
        <header className="hero">
          <h1>Physics Courses</h1>
          <p className="byline">
            by <strong>Dr Rudra Banerjee</strong>
            <br />
            MAVENs Group · Physics and Nanotechnology, SRMIST
          </p>
          <p className="lead">
            Lecture notes, classroom demonstrations, numerical workbenches and practice questions, in one place.
          </p>
        </header>

        <section aria-labelledby="courses-head">
          <h2 id="courses-head" className="sr-only">All courses</h2>
          <ul className="course-list">
            {courses.map((c) => (
              <li key={c.id}>
                <CourseCard course={c} done={completed.filter((k) => k.startsWith(`${c.id}:`)).length} />
              </li>
            ))}
          </ul>
        </section>

        <footer className="credit">
          <a href="https://mavens-group.github.io/">
            <GroupLogo />
            MAVENs Group
          </a>
        </footer>
      </main>
    </div>
  );
}
