import { courseHref, labHref } from "../../routing";
import { inSyllabusOrder } from "../syllabus";
import type { AnyMechanicsLab, CourseManifest } from "../types";
import { Typeset } from "../Typeset";
import { ButtonLink } from "../ui/Button";
import { Icon } from "../ui/Icon";
import type { NextTab } from "./nextTab";

/** Closes every lab page: on to the next tab, or to the labs either side in the syllabus. */
export function LabPager({
  course,
  labs,
  lab,
  nextTab,
}: {
  course: CourseManifest;
  labs: ReadonlyArray<AnyMechanicsLab>;
  lab: AnyMechanicsLab;
  nextTab?: NextTab;
}) {
  const order = inSyllabusOrder(course, labs);
  const at = order.findIndex((l) => l.id === lab.id);
  const previous = order[at - 1];
  const next = order[at + 1];

  return (
    <nav className="pager" aria-label="Continue">
      {nextTab && (
        <div className="pager-continue">
          <ButtonLink href={nextTab.href}>
            Continue to {nextTab.label}
            <Icon name="chevronRight" />
          </ButtonLink>
        </div>
      )}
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
