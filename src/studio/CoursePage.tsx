import { useMemo, useState } from "react";
import { GlobalBar } from "./Chrome";
import { loadCompletedKeys } from "./progress";
import type { AnyMechanicsLab, CourseManifest, SketchLayer } from "./types";

type CourseTab = "roadmap" | "demos" | "workbenches";

function SketchPreview({ compute }: { compute: () => ReadonlyArray<SketchLayer> }) {
  const svgPaths = useMemo(() => {
    const layers = compute();
    const all = layers.flatMap((l) => l.points);
    if (all.length === 0) return [];
    const xs = all.map((p) => p[0]);
    const ys = all.map((p) => p[1]);
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const yMin = Math.min(...ys);
    const yMax = Math.max(...ys);
    const dx = Math.max(1e-6, xMax - xMin);
    const dy = Math.max(1e-6, yMax - yMin);

    return layers.map((layer) => ({
      role: layer.role,
      d: layer.points
        .map(([x, y], idx) => {
          const sx = 18 + ((x - xMin) / dx) * 444;
          const sy = 152 - ((y - yMin) / dy) * 134;
          return `${idx === 0 ? "M" : "L"}${sx.toFixed(1)} ${sy.toFixed(1)}`;
        })
        .join(" "),
    }));
  }, [compute]);

  return (
    <svg className="st-sketch" viewBox="0 0 480 170" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {svgPaths.map((p, i) => (
        <path key={i} className={`sk-${p.role}`} d={p.d} />
      ))}
    </svg>
  );
}

function LabGrid({
  courseId,
  items,
  completed,
}: {
  courseId: string;
  items: ReadonlyArray<AnyMechanicsLab>;
  completed: Set<string>;
}) {
  return (
    <div className="st-bento">
      {items.map((lab) => {
        const isDone = completed.has(`${courseId}:${lab.id}`);
        return (
          <a key={lab.id} href={`#/course/${courseId}/${lab.id}`} className="st-card">
            <SketchPreview compute={lab.sketch} />
            <div className="st-card-meta">
              <div className="st-card-kicker-row">
                <span className="st-card-kicker">{lab.unit}</span>
                {isDone && <span className="st-done-pill">✓ Completed</span>}
              </div>
              <h2>{lab.title}</h2>
              <p>{lab.subtitle}</p>
              <div className="st-tag-row">
                {lab.tags.map((tag) => (
                  <span key={tag} className="st-tag">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
}

export function CoursePage({
  course,
  allCourses,
  labs,
}: {
  course: CourseManifest;
  allCourses: ReadonlyArray<CourseManifest>;
  labs: ReadonlyArray<AnyMechanicsLab>;
}) {
  const [tab, setTab] = useState<CourseTab>("roadmap");
  const completed = loadCompletedKeys();
  const labById = useMemo(() => new Map(labs.map((l) => [l.id, l])), [labs]);
  const demos = useMemo(() => labs.filter((l) => l.kind === "demo"), [labs]);
  const workbenches = useMemo(() => labs.filter((l) => l.kind === "exercise"), [labs]);

  return (
    <>
      <GlobalBar courses={allCourses} currentCourse={course} />
      <div className="st-local-bar">
        <div className="st-bar-inner">
          <div className="st-local-title">
            <a href="#/" className="st-back-link">
              ← Courses
            </a>
            <span className="st-unit-pill">{course.level}</span>
            <h1>{course.title}</h1>
          </div>
          <div className="st-tabs" role="tablist" aria-label={course.title}>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "roadmap"}
              onClick={() => setTab("roadmap")}
            >
              Roadmap & PDFs
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "demos"}
              onClick={() => setTab("demos")}
            >
              Concept Demos ({demos.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "workbenches"}
              onClick={() => setTab("workbenches")}
            >
              Audit Workbenches ({workbenches.length})
            </button>
          </div>
        </div>
      </div>

      <main className="st-lab-main">
        <div className="st-lab-intro">
          <p>{course.subtitle}</p>
        </div>

        {tab === "roadmap" && (
          <>
            <section aria-labelledby="res-head">
              <div className="st-section-head">
                <h2 id="res-head">Lecture Notes & Question Bank</h2>
                <span>Compiled PDFs — open in browser or download for offline study</span>
              </div>
              <div className="st-resource-grid">
                {course.resources.map((res) => (
                  <a
                    key={res.id}
                    href={res.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="st-resource-card"
                  >
                    <span className="st-unit-pill">{res.badge}</span>
                    <h3>{res.title}</h3>
                    <p>{res.subtitle}</p>
                    <span className="st-course-cta">Open PDF ↗</span>
                  </a>
                ))}
              </div>
            </section>

            <section aria-labelledby="units-head">
              <div className="st-section-head">
                <h2 id="units-head">Unit-by-Unit Interactive Roadmap</h2>
                <span>Jump directly to the classroom demo or audit workbench for each unit</span>
              </div>
              <div className="st-unit-list">
                {course.units.map((u) => (
                  <article key={u.number} className="st-unit-card">
                    <div>
                      <span className="st-unit-pill">{u.number}</span>
                      <h3>{u.title}</h3>
                      <p>{u.summary}</p>
                    </div>
                    <div className="st-unit-links">
                      {u.labIds.map((id) => {
                        const item = labById.get(id);
                        if (!item) return null;
                        const isDone = completed.has(`${course.id}:${item.id}`);
                        return (
                          <a
                            key={item.id}
                            href={`#/course/${course.id}/${item.id}`}
                            className="st-unit-chip"
                          >
                            <span>
                              {item.kind === "demo" ? "Demo" : "Audit"} · {item.title}
                            </span>
                            <span>{isDone ? "✓" : "→"}</span>
                          </a>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === "demos" && <LabGrid courseId={course.id} items={demos} completed={completed} />}
        {tab === "workbenches" && (
          <LabGrid courseId={course.id} items={workbenches} completed={completed} />
        )}
      </main>
    </>
  );
}
