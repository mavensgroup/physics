import { GlobalBar } from "./Chrome";
import { loadCompletedKeys } from "./progress";
import type { CourseManifest } from "./types";

export function CourseHubHome({ courses }: { courses: ReadonlyArray<CourseManifest> }) {
  const completed = loadCompletedKeys();

  return (
    <>
      <GlobalBar courses={courses} />
      <main className="st-home">
        <header className="st-hero">
          <p className="st-eyebrow">Department of Physics & Nanotechnology · SRMIST</p>
          <h1>Physics Teaching Hub</h1>
          <p>
            Lecture notes, question banks, guided classroom demonstrations, and interactive
            numerical workbenches — all in one fast, offline-ready site.
          </p>
        </header>

        <section aria-labelledby="sec-courses">
          <div className="st-section-head">
            <h2 id="sec-courses">Courses</h2>
            <span>Select a course to open notes, syllabus roadmap & interactive labs</span>
          </div>

          <div className="st-course-grid">
            {courses.map((course) => {
              const totalInteractive = course.demoCount + course.workbenchCount;
              const doneCount = [...completed].filter((k) => k.startsWith(`${course.id}:`)).length;

              return (
                <a key={course.id} href={`#/course/${course.id}`} className="st-course-card">
                  <div className="st-course-top">
                    <span className="st-unit-pill">{course.code}</span>
                    <span className="st-course-level">{course.level}</span>
                  </div>

                  <h2>{course.title}</h2>
                  <p>{course.subtitle}</p>

                  <div className="st-tag-row">
                    {course.tags.map((tag) => (
                      <span key={tag} className="st-tag">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="st-course-footer">
                    <span>
                      {course.resources.length} PDFs · {course.units.length} Units ·{" "}
                      {totalInteractive} Interactive Modules
                    </span>
                    <span className="st-course-cta">
                      {doneCount > 0 ? `${doneCount}/${totalInteractive} done · ` : ""}Open Course →
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      </main>
    </>
  );
}
