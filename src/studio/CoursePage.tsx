import { useMemo } from "react";
import { courseHref, homeHref, labHref, notesHref, questionsHref } from "../routing";
import { GlobalBar, PageBar, PageHeader } from "./Chrome";
import { loadCompletedKeys } from "./progress";
import type { AnyMechanicsLab, CourseLabs, CourseManifest, SketchLayer } from "./types";
import { FurtherStudy, References } from "./References";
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

/** The web page of a chapter, which links to the PDF, or else the PDF itself. Many PDF apps ignore the position in a link and open at page 1, so it also says where to go. */
function ReadingLink({ course, chapter }: { course: CourseManifest; chapter: number }) {
  const web = course.chapters.has(chapter);
  // LaTeX hyperref names every chapter's start "chapter.N", wherever its page ends up
  const href = web ? notesHref(course.id, chapter) : `${course.reading[0]?.href}#nameddest=chapter.${chapter}`;
  return (
    <li>
      <a href={href} className="row-link" {...(web ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
        <span>Read Chapter {chapter} of the notes</span>
        <span className="row-end">{web ? <Icon name="chevronRight" /> : <>PDF <Icon name="external" /></>}</span>
      </a>
    </li>
  );
}

/** The chapter's programs on Google Colab, where they can be run and changed. */
function NotebookLink({ course, chapter }: { course: CourseManifest; chapter: number }) {
  const { folder, chapters } = course.notebooks ?? { folder: "", chapters: [] };
  if (!chapters.includes(chapter)) return null;
  return (
    <li>
      <a href={`${folder}/chapter-${chapter}.ipynb`} className="row-link" target="_blank" rel="noopener noreferrer">
        <span>
          Run the programs of Chapter {chapter}
          <small>In your browser, with a Google account</small>
        </span>
        <span className="row-end">Colab <Icon name="external" /></span>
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
  labs: CourseLabs;
  tab?: string;
}) {
  const completed = loadCompletedKeys();
  const demos = labs.all.filter((l) => l.kind === "demo");
  const workbenches = labs.all.filter((l) => l.kind === "exercise");

  const tabs = [
    { id: "syllabus", label: "Syllabus" },
    { id: "demos", label: "Demos", count: demos.length },
    { id: "workbenches", label: "Workbenches", count: workbenches.length },
  ];
  const tab = tabs.find((t) => t.id === requestedTab)?.id ?? "syllabus";

  return (
    <>
      <GlobalBar courses={allCourses} currentCourse={course} />
      <PageBar
        title={course.title}
        back={{ href: homeHref, label: "Courses", to: "all courses" }}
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
                {course.reading.map((r) => (
                  <li key={r.href}>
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
              <h2 id="units-head">Chapters</h2>
              <ol className="units">
                {course.units.map((u, i) => (
                  <li key={u.id} className="unit">
                    <p className="kicker">{u.number}</p>
                    <div>
                      <h3><Typeset text={u.title} /></h3>
                      <p><Typeset text={u.summary} /></p>
                      <ul className="unit-labs">
                        {u.chapters.map((c) => <ReadingLink key={c} course={course} chapter={c} />)}
                        {u.chapters.map((c) => <NotebookLink key={c} course={course} chapter={c} />)}
                        {labs.byUnit[i]?.map((lab) => (
                          <li key={lab.id}>
                            <a href={labHref(course.id, lab.id)} className="row-link">
                              <span>
                                <Typeset text={lab.title} />
                                <small>{lab.kind === "demo" ? "Demo" : "Workbench"}</small>
                              </span>
                              <span className="row-end">
                                {completed.has(`${course.id}:${lab.id}`) && <span className="done">Completed</span>}
                                <Icon name="chevronRight" />
                              </span>
                            </a>
                          </li>
                        ))}
                        {u.loadQuestions && (
                          <li>
                            <a href={questionsHref(course.id, u.id)} className="row-link">
                              <span>
                                Practice questions<span className="sr-only">, {u.number}</span>
                                <small>With answers</small>
                              </span>
                              <span className="row-end"><Icon name="chevronRight" /></span>
                            </a>
                          </li>
                        )}
                      </ul>
                      <FurtherStudy course={course} unit={u} />
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <References course={course} />
          </>
        )}
        {tab === "demos" && <LabGrid courseId={course.id} items={demos} completed={completed} />}
        {tab === "workbenches" && <LabGrid courseId={course.id} items={workbenches} completed={completed} />}
      </main>
    </>
  );
}
