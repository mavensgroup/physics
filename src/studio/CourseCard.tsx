import { useMemo } from "react";
import { courseHref } from "../routing";
import type { CourseManifest, SketchLayer } from "./types";

const MARGIN = 0.07;

/** Draws the cover at true proportions, scaled to fit whatever space the card gives it. */
function Cover({ draw }: { draw: () => ReadonlyArray<SketchLayer> }) {
  const { viewBox, paths } = useMemo(() => {
    const layers = draw();
    const xs = layers.flatMap((l) => l.points.map((p) => p[0]));
    const ys = layers.flatMap((l) => l.points.map((p) => -p[1]));
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
    const [w, h] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
    const pad = MARGIN * Math.max(w, h);
    return {
      viewBox: [x0 - pad, y0 - pad, w + 2 * pad, h + 2 * pad].map((n) => n.toFixed(3)).join(" "),
      paths: layers.map((l) => ({
        role: l.role,
        d: `M${l.points.map(([x, y]) => `${x.toFixed(3)} ${(-y).toFixed(3)}`).join("L")}`,
      })),
    };
  }, [draw]);

  return (
    <svg viewBox={viewBox} aria-hidden="true">
      {paths.map((p, i) => (
        <path key={i} data-role={p.role} d={p.d} />
      ))}
    </svg>
  );
}

export function CourseCard({ course, done }: { course: CourseManifest; done: number }) {
  const labs = course.demoCount + course.workbenchCount;
  return (
    <a href={courseHref(course.id)} className="course-card">
      {course.cover && (
        <div className="course-cover">
          <Cover draw={course.cover} />
        </div>
      )}
      <div className="course-body">
        <h3>{course.title}</h3>
        <p>{course.subtitle}</p>
        <p className="course-facts">
          {course.level}
          <br />
          {course.units.length} units, {labs} interactive labs, {course.resources.length} PDFs
          {done > 0 && (
            <>
              <br />
              <span className="done">{done} of {labs} labs completed</span>
            </>
          )}
        </p>
      </div>
    </a>
  );
}
