import type { CourseManifest } from "../studio/types";
import { classicalMechanicsCourse } from "./classical-mechanics";

// Add future courses (e.g. Mathematical Methods in Physics, Computational Physics,
// Quantum Mechanics) by creating one manifest file in src/courses/ and registering it here.
export const COURSES: ReadonlyArray<CourseManifest> = [classicalMechanicsCourse];
