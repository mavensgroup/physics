import { courseHref, labHref } from "../../routing";
import { inSyllabusOrder } from "../syllabus";
import type { AnyMechanicsLab, CourseManifest } from "../types";
import { Typeset } from "../Typeset";
import { Icon } from "../ui/Icon";

/** Closes every lab page: the labs before and after this one in the syllabus. */
export function LabPager({
  course,
  labs,
  lab,
}: {
  course: CourseManifest;
  labs: ReadonlyArray<AnyMechanicsLab>;
  lab: AnyMechanicsLab;
}) {
  const order = inSyllabusOrder(course, labs);
  const at = order.findIndex((l) => l.id === lab.id);
  const previous = order[at - 1];
  const next = order[at + 1];

  return (
    <nav className="pager" aria-label="Labs in this course">
      {previous && (
        <a href={labHref(course.id, previous.id)} className="pager-link" rel="prev">
          <Icon name="chevronLeft" />
          <span>
            <small>Previous lab</small>
            <Typeset text={previous.title} />
          </span>
        </a>
      )}
      <a
        href={next ? labHref(course.id, next.id) : courseHref(course.id)}
        className="pager-link"
        data-end
        rel={next && "next"}
      >
        <span>
          <small>{next ? "Next lab" : "Last lab in the course"}</small>
          <Typeset text={next ? next.title : `Back to ${course.title}`} />
        </span>
        <Icon name="chevronRight" />
      </a>
    </nav>
  );
}
