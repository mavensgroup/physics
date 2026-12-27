import type { CourseManifest, CourseUnit } from "./types";
import { Typeset } from "./Typeset";

/** "Further study: Goldstein, Ch. 4–5; ..." Plain text: the books are not on this site. */
export function FurtherStudy({ course, unit }: { course: CourseManifest; unit: CourseUnit }) {
  const entries = (unit.furtherStudy ?? []).flatMap(({ book, where }) => {
    const found = course.references?.find((r) => r.id === book);
    return found ? [`${found.short}, ${where}`] : [];
  });
  if (entries.length === 0) return null;
  return (
    <p className="further-study">
      <strong>Further study:</strong> <Typeset text={`${entries.join("; ")}.`} />
    </p>
  );
}

/** The course's books, once, with whatever a student should know before choosing one. */
export function References({ course }: { course: CourseManifest }) {
  if (!course.references?.length) return null;
  return (
    <section className="block" aria-labelledby="references-head">
      <h2 id="references-head">References</h2>
      <ul className="rows">
        {course.references.map((r) => (
          <li key={r.id} className="reference">
            <p>
              {r.authors}, <cite>{r.href ? <a className="link" href={r.href}>{r.title}</a> : r.title}</cite>, {r.edition}.
            </p>
            {r.note && <p className="reference-note"><Typeset text={r.note} /></p>}
            {r.caution && <p className="reference-note"><strong className="caution">Take care:</strong> <Typeset text={r.caution} /></p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
