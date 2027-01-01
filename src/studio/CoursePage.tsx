import { lazy, Suspense, type CSSProperties } from "react";
import { classHref, courseHref, labHref, notesHref, questionsHref } from "../routing";
import { GlobalBar, PageBar, PageHeader } from "./Chrome";
import { loadCompletedKeys } from "./progress";
import type { AnyMechanicsLab, CourseLabs, CourseManifest, CourseUnit } from "./types";
import { guessOf } from "./class/guess";
import { FurtherStudy, References } from "./References";
import { Sketch } from "./Sketch";
import { Typeset } from "./Typeset";
import { Icon, type IconName } from "./ui/Icon";

// It carries the maths typesetter, so the page doesn't wait for it
const CatchTheAI = lazy(() => import("./questions/CatchTheAI").then((m) => ({ default: m.CatchTheAI })));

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
              <Sketch compute={lab.sketch} trace="hover" />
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

/** The main path through a chapter. Its web page, which links to the PDF, or else the PDF itself. Many PDF apps ignore the position in a link and open at page 1, so it also says where to go. */
function ReadingLink({ course, chapter, only }: { course: CourseManifest; chapter: number; only: boolean }) {
  const web = course.chapters.has(chapter);
  // LaTeX hyperref names every chapter's start "chapter.N", wherever its page ends up
  const href = web ? notesHref(course.id, chapter) : `${course.reading[0]?.href}#nameddest=chapter.${chapter}`;
  return (
    <a href={href} className="read-card" {...(web ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
      <Icon name={web ? "webPage" : "pdf"} />
      <span>
        <strong>
          {only ? "Read notes" : `Read Chapter ${chapter}`}
          {only && <span className="sr-only">, Chapter {chapter}</span>}
        </strong>
        {web ? <span className="sr-only">, web page</span> : <small>PDF, Chapter {chapter}</small>}
      </span>
      <Icon name={web ? "chevronRight" : "external"} />
    </a>
  );
}

/** Demos or workbenches: named once, with a picture of each under the name. */
function UnitLabs({
  courseId,
  icon,
  one,
  many,
  labs,
  completed,
}: {
  courseId: string;
  icon: IconName;
  one: string;
  many: string;
  labs: ReadonlyArray<AnyMechanicsLab>;
  completed: Set<string>;
}) {
  if (labs.length === 0) return null;
  return (
    <section className="unit-labs" style={{ "--count": Math.min(labs.length, 4) } as CSSProperties}>
      <h4 className="group-head"><Icon name={icon} />{labs.length === 1 ? one : many}</h4>
      <ul>
        {labs.map((lab) => (
          <li key={lab.id}>
            <a href={labHref(courseId, lab.id)} className="lab-tile">
              <div className="lab-thumb"><Sketch compute={lab.sketch} width={280} trace="hover" /></div>
              <p>
                <Typeset text={lab.title} />
                {completed.has(`${courseId}:${lab.id}`) && <small className="done">Completed</small>}
              </p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The question for class, and the guess that this student has made. */
function UnitClass({ course, unit }: { course: CourseManifest; unit: CourseUnit }) {
  if (!unit.inClass) return null;
  const guess = guessOf(course.id, unit.id, unit.inClass);
  return (
    <section className="unit-panel">
      <h4 className="group-head"><Icon name="people" />In class</h4>
      <a href={classHref(course.id, unit.id)} className="row-link">
        <span>
          <Typeset text={unit.inClass.title} />
          <small>{guess ? `You say ${guess}. Bring it to class.` : "Make your guess before you come"}</small>
        </span>
        <span className="row-end"><Icon name="chevronRight" /></span>
      </a>
    </section>
  );
}

/** The questions, and the chapter's programs on Google Colab, where they can be run and changed. */
function UnitPractice({ course, unit }: { course: CourseManifest; unit: CourseUnit }) {
  const { folder, chapters } = course.notebooks ?? { folder: "", chapters: [] };
  const notebooks = unit.chapters.filter((c) => chapters.includes(c));
  if (!unit.loadQuestions && notebooks.length === 0) return null;
  return (
    <section className="unit-panel">
      <h4 className="group-head"><Icon name="pencil" />Practice</h4>
      <ul>
      {unit.loadQuestions && (
        <li>
          <a href={questionsHref(course.id, unit.id)} className="row-link">
            <span>Questions with answers<span className="sr-only">, {unit.number}</span></span>
            <span className="row-end"><Icon name="chevronRight" /></span>
          </a>
        </li>
      )}
      {notebooks.map((c) => (
        <li key={c}>
          <a href={`${folder}/chapter-${c}.ipynb`} className="row-link" target="_blank" rel="noopener noreferrer">
            <span>
              Run the programs{unit.chapters.length > 1 ? ` of Chapter ${c}` : <span className="sr-only"> of Chapter {c}</span>}
              <small>In your browser, with a Google account</small>
            </span>
            <span className="row-end">Colab <Icon name="external" /></span>
          </a>
        </li>
      ))}
      </ul>
    </section>
  );
}

function Unit({
  course,
  unit,
  labs,
  completed,
}: {
  course: CourseManifest;
  unit: CourseUnit;
  labs: ReadonlyArray<AnyMechanicsLab>;
  completed: Set<string>;
}) {
  const shared = { courseId: course.id, completed };
  return (
    <li className="unit">
      <div className="unit-text">
        <p className="kicker">{unit.number}</p>
        <h3><Typeset text={unit.title} /></h3>
        <p><Typeset text={unit.summary} /></p>
        <FurtherStudy course={course} unit={unit} />
      </div>
      <div className="unit-reading">
        {unit.chapters.map((c) => (
          <ReadingLink key={c} course={course} chapter={c} only={unit.chapters.length === 1} />
        ))}
        <UnitClass course={course} unit={unit} />
      </div>
      {labs.length > 0 && (
        <div className="unit-gallery">
          <UnitLabs {...shared} icon="orbit" one="Demo" many="Demos" labs={labs.filter((l) => l.kind === "demo")} />
          <UnitLabs {...shared} icon="sliders" one="Workbench" many="Workbenches" labs={labs.filter((l) => l.kind === "exercise")} />
        </div>
      )}
      <div className="unit-practice"><UnitPractice course={course} unit={unit} /></div>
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
  ].filter((t) => t.count !== 0); // no tab for an empty page
  const tab = tabs.find((t) => t.id === requestedTab)?.id ?? "syllabus";
  const flawed = course.catchTheAI;
  const flawedUnit = course.units.find((u) => u.id === flawed?.unit);

  return (
    <>
      <GlobalBar courses={allCourses} currentCourse={course} />
      <PageBar
        title={course.title}
        tabs={tabs}
        current={tab}
        hrefFor={(id) => courseHref(course.id, id === "syllabus" ? undefined : id)}
      />
      <main className="page">
        <div className={tab === "syllabus" ? "course-hero" : undefined}>
          <div>
            <PageHeader kicker={course.level} title={course.title} lead={course.subtitle} />
            {tab === "syllabus" && course.reading.map((r) => (
              <a key={r.href} href={r.href} target="_blank" rel="noopener noreferrer" className="pdf-card">
                <Icon name="pdf" />
                <span>
                  <strong>{r.title}</strong>
                  <small>{r.subtitle}</small>
                </span>
                <span className="row-end"><span className="sr-only">PDF</span><Icon name="external" /></span>
              </a>
            ))}
          </div>
          {tab === "syllabus" && course.cover && (
            <figure>
              <Sketch compute={course.cover.sketch} width={480} height={400} trace="once" />
              <figcaption><Typeset text={course.cover.caption} /></figcaption>
            </figure>
          )}
        </div>

        {tab === "syllabus" && (
          <>
            {flawed && flawedUnit?.loadQuestions && (
              <section className="block catch-card" aria-labelledby="catch-head">
                <h2 id="catch-head">Can you catch the AI?</h2>
                <Suspense fallback={null}>
                  <CatchTheAI
                    course={course}
                    unit={flawedUnit}
                    load={flawedUnit.loadQuestions}
                    title={flawed.question}
                    wrongStep={flawed.wrongStep}
                  />
                </Suspense>
              </section>
            )}

            <section className="block" aria-labelledby="units-head">
              <h2 id="units-head">Chapters</h2>
              {course.units.some((u) => u.inClass) && (
                <p className="section-lead">Every chapter has a question for class. Make your guess here first. The answer is not on this site.</p>
              )}
              <ol className="units">
                {course.units.map((u, i) => (
                  <Unit key={u.id} course={course} unit={u} labs={labs.byUnit[i] ?? []} completed={completed} />
                ))}
              </ol>
              {course.toCome && <p className="section-lead"><Typeset text={course.toCome} /></p>}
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
