import type { AnyMechanicsLab, CourseManifest } from "./types";

/**
 * The course's labs in teaching order: unit by unit, each lab once, where it first appears.
 * Labs that no unit mentions come last, so none is unreachable.
 */
export function inSyllabusOrder(
  course: CourseManifest,
  labs: ReadonlyArray<AnyMechanicsLab>,
): ReadonlyArray<AnyMechanicsLab> {
  const ids = new Set([...course.units.flatMap((u) => u.labIds), ...labs.map((l) => l.id)]);
  const byId = new Map(labs.map((l) => [l.id, l]));
  return [...ids].flatMap((id) => byId.get(id) ?? []);
}
