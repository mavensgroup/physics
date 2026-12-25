import { useMemo } from "react";
import { courseHref, labHref, questionsHref } from "../routing";
import { GlobalBar, PageHeader, TabBar } from "./Chrome";
import { loadCompletedKeys } from "./progress";
import type { AnyMechanicsLab, CourseManifest, SketchLayer, UnitReading } from "./types";
import { Typeset } from "./Typeset";
import { Icon } from "./ui/Icon";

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
    // One scale for both axes, so circles stay circles
    const scale = Math.min(444 / Math.max(1e-6, xMax - xMin), 134 / Math.max(1e-6, yMax - yMin));
    const xMid = (xMin + xMax) / 2;
    const yMid = (yMin + yMax) / 2;

    return layers.map((layer) => ({
      role: layer.role,
      d: layer.points
        .map(([x, y], idx) => {
          const sx = 240 + (x - xMid) * scale;
          const sy = 85 - (y - yMid) * scale;
          return `${idx === 0 ? "M" : "L"}${sx.toFixed(1)} ${sy.toFixed(1)}`;
        })
        .join(" "),
    }));
  }, [compute]);

  return (
    <svg className="sketch" viewBox="0 0 480 170" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {svgPaths.map((p, i) => (
        <path key={i} data-role={p.role} d={p.d} />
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
    <ul className="lab-grid">
      {items.map((lab) => (
        <li key={lab.id}>
          <a href={labHref(courseId, lab.id)} className="lab-card">
            <div className="lab-thumb">
              <SketchPreview compute={lab.sketch} />
            </div>
            <p className="kicker">
              <Typeset text={lab.unit} />
              {completed.has(`${courseId}:${lab.id}`) && <span className="done"> · Completed</span>}
            </p>
            <h3><Typeset text={lab.title} /></h3>
            <p><Typeset text={lab.subtitle} /></p>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** "chapter.2" becomes "Chapter 2". Many PDF apps open at page 1, so the link also says where to go. */
function placeInNotes(destination: string): string {
  const [kind = "", ...number] = destination.split(".");
  return `${kind.charAt(0).toUpperCase()}${kind.slice(1)} ${number.join(".")}`;
}

function ReadingLink({ course, reading }: { course: CourseManifest; reading?: UnitReading }) {
  const resource = course.resources.find((r) => r.id === reading?.resourceId);
  if (!reading || !resource) return null;
  return (
    <li>
      <a
        href={`${resource.href}#nameddest=${encodeURIComponent(reading.destination)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="row-link"
      >
        <span>
          Read {placeInNotes(reading.destination)} of the notes{reading.topic && ` (${reading.topic})`}
        </span>
        <span className="row-end">PDF <Icon name="external" /></span>
      </a>
    </li>
  );
}

export function CoursePage({
  course,
  allCourses,
  labs,
  tab: requestedTab,
}: {
  course: CourseManifest;
  allCourses: ReadonlyArray<CourseManifest>;
  labs: ReadonlyArray<AnyMechanicsLab>;
  tab?: string;
}) {
  const completed = loadCompletedKeys();
  const labById = useMemo(() => new Map(labs.map((l) => [l.id, l])), [labs]);
  const demos = labs.filter((l) => l.kind === "demo");
  const workbenches = labs.filter((l) => l.kind === "exercise");

  const tabs = [
    { id: "syllabus", label: "Syllabus" },
    { id: "demos", label: "Demos", count: demos.length },
    { id: "workbenches", label: "Workbenches", count: workbenches.length },
  ];
  const tab = tabs.find((t) => t.id === requestedTab)?.id ?? "syllabus";

  return (
    <>
      <GlobalBar courses={allCourses} currentCourse={course} />
      <TabBar
        title={course.title}
        tabs={tabs}
        current={tab}
        hrefFor={(id) => courseHref(course.id, id === "syllabus" ? undefined : id)}
      />
      <main className="page">
        <PageHeader kicker={course.level} title={course.title} lead={course.subtitle} />

        {tab === "syllabus" && (
          <>
            <section className="block" aria-labelledby="reading-head">
              <h2 id="reading-head">Reading</h2>
              <ul className="rows">
                {course.resources.map((r) => (
                  <li key={r.id}>
                    <a href={r.href} target="_blank" rel="noopener noreferrer" className="row-link">
                      <span>
                        <strong>{r.title}</strong>
                        <small>{r.subtitle}</small>
                      </span>
                      <span className="row-end">PDF <Icon name="external" /></span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section className="block" aria-labelledby="units-head">
              <h2 id="units-head">Units</h2>
              <ol className="units">
                {course.units.map((u) => (
                  <li key={u.number} className="unit">
                    <p className="kicker">{u.number}</p>
                    <div>
                      <h3><Typeset text={u.title} /></h3>
                      <p><Typeset text={u.summary} /></p>
                      <ul className="unit-labs">
                        <ReadingLink course={course} reading={u.reading} />
                        {u.labIds.map((id) => {
                          const lab = labById.get(id);
                          if (!lab) return null;
                          return (
                            <li key={id}>
                              <a href={labHref(course.id, id)} className="row-link">
                                <span>
                                  <Typeset text={lab.title} />
                                  <small>{lab.kind === "demo" ? "Demo" : "Workbench"}</small>
                                </span>
                                <span className="row-end">
                                  {completed.has(`${course.id}:${id}`) && <span className="done">Completed</span>}
                                  <Icon name="chevronRight" />
                                </span>
                              </a>
                            </li>
                          );
                        })}
                        {u.questions && (
                          <li>
                            <a href={questionsHref(course.id, u.questions.id)} className="row-link">
                              <span>
                                Practice questions<span className="sr-only">, {u.number}</span>
                                <small>With answers</small>
                              </span>
                              <span className="row-end"><Icon name="chevronRight" /></span>
                            </a>
                          </li>
                        )}
                      </ul>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
        {tab === "demos" && <LabGrid courseId={course.id} items={demos} completed={completed} />}
        {tab === "workbenches" && <LabGrid courseId={course.id} items={workbenches} completed={completed} />}
      </main>
    </>
  );
}
