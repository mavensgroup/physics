import { courseHref } from "../routing";
import { GlobalBar } from "./Chrome";
import { loadCompletedKeys } from "./progress";
import type { CourseManifest } from "./types";
import { GroupLogo } from "./ui/GroupLogo";
import { Icon } from "./ui/Icon";

export function CourseHubHome({ courses }: { courses: ReadonlyArray<CourseManifest> }) {
  const completed = [...loadCompletedKeys()];

  return (
    <>
      <GlobalBar courses={courses} />
      <main className="page">
        <header className="hero">
          <p className="kicker">Department of Physics &amp; Nanotechnology, SRMIST</p>
          <h1>Physics Courses</h1>
          <p className="lead">
            Lecture notes, question banks, classroom demonstrations and numerical workbenches, in one place.
          </p>
        </header>

        <section aria-labelledby="courses-head">
          <h2 id="courses-head" className="sr-only">All courses</h2>
          <ul className="course-list">
            {courses.map((c) => {
              const labs = c.demoCount + c.workbenchCount;
              const done = completed.filter((k) => k.startsWith(`${c.id}:`)).length;
              return (
                <li key={c.id}>
                  <a href={courseHref(c.id)} className="course-row">
                    <span className="kicker">{c.level}</span>
                    <h3>{c.title}</h3>
                    <p>{c.subtitle}</p>
                    <span className="course-facts">
                      {c.units.length} units, {labs} interactive labs, {c.resources.length} PDFs
                      {done > 0 && ` (${done} of ${labs} labs completed)`}
                    </span>
                    <Icon name="chevronRight" />
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        <footer className="credit">
          <a href="https://mavens-group.github.io/">
            <GroupLogo />
            MAVENs Group, SRMIST
          </a>
        </footer>
      </main>
    </>
  );
}
