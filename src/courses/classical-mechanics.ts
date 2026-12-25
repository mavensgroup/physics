import type { CourseManifest, SketchLayer } from "../studio/types";

/** A precessing orbit r = p / (1 + e cos γθ), held between its two turning-point circles. */
function precessingOrbit(): ReadonlyArray<SketchLayer> {
  const p = 1;
  const e = 0.55;
  const gamma = 8 / 9; // closes after 9 revolutions, tracing 8 petals
  const curve = (r: (theta: number) => number, turns: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const theta = (i / steps) * turns * 2 * Math.PI;
      return [r(theta) * Math.cos(theta), r(theta) * Math.sin(theta)] as const;
    });
  return [
    { role: "accent", points: curve(() => p / (1 - e), 1, 120) },
    { role: "accent", points: curve(() => p / (1 + e), 1, 90) },
    { role: "primary", points: curve((t) => p / (1 + e * Math.cos(gamma * t)), 9, 1080) },
  ];
}

export const classicalMechanicsCourse: CourseManifest = {
  id: "classical-mechanics",
  code: "PHYS · Core",
  level: "B.Sc. (Hons.) / M.Sc.",
  title: "Classical Mechanics",
  subtitle:
    "From Newtonian breakdown to Lagrangian symmetries, Hamiltonian phase-space geometry, rigid-body rotations, and Special Relativity — paired with interactive demos and numerical workbenches.",
  tags: ["Lecture Notes PDF", "3 Concept Demos", "3 Workbenches"],
  demoCount: 3,
  workbenchCount: 3,
  resources: [
    {
      id: "notes",
      badge: "PDF · Full Book",
      title: "Classical Mechanics Lecture Notes",
      subtitle: "Units 1–5 with worked examples, exercises, and answers at the back.",
      href: "./courses/classical-mechanics/cmech.pdf",
    },
  ],
  units: [
    {
      number: "Unit 1",
      title: "Recapitulation: What Newton Gives Us (and Where It Breaks)",
      summary:
        "Inertial frames, Galilean invariance, variable-mass traps, systems of particles, and why free-body diagrams turn hostile on coupled constraints.",
      reading: { resourceId: "notes", destination: "chapter.1" },
      questions: { id: "newton", load: () => import("../questions/classical-mechanics/newton.tex") },
      labIds: ["planetary-reference-frames"],
    },
    {
      number: "Unit 2",
      title: "The Lagrangian Formulation & Central Forces",
      summary:
        "Holonomic vs. non-holonomic constraints, virtual δr vs. real dr, D'Alembert's principle, Noether's theorem, Jacobi integral h vs. E, and Bertrand's central-force orbits.",
      reading: { resourceId: "notes", destination: "chapter.2" },
      questions: { id: "lagrangian", load: () => import("../questions/classical-mechanics/lagrangian.tex") },
      labIds: ["virtual-vs-small-displacement", "virtual-work-rheonomic", "kepler-formalisms"],
    },
    {
      number: "Unit 3",
      title: "Hamiltonian Mechanics, Phase Space & Liouville's Theorem",
      summary:
        "Legendre transforms, canonical transformations, Poisson brackets, symplectic phase-space area conservation, and Hamilton–Jacobi theory.",
      reading: { resourceId: "notes", destination: "chapter.3" },
      questions: { id: "hamiltonian", load: () => import("../questions/classical-mechanics/hamiltonian.tex") },
      labIds: ["liouville-phase-flow", "kepler-formalisms"],
    },
    {
      number: "Rigid Body & Relativity",
      title: "3D Rotations, Euler Angles & Special Relativity",
      summary:
        "SO(3) direction cosines, Proper Euler (ZXZ) vs. Tait–Bryan (ZYX), Line of Nodes, gimbal-lock singularities, Lorentz transformations, and Minkowski spacetime.",
      reading: { resourceId: "notes", destination: "chapter.4", topic: "Relativity" },
      questions: { id: "relativity", load: () => import("../questions/classical-mechanics/relativity.tex") },
      labIds: ["euler-angles-gimbal"],
    },
  ],
  cover: precessingOrbit,
  loadLabs: async () => {
    const mod = await import("../labs/classical-mechanics/index");
    return mod.CLASSICAL_MECHANICS_LABS;
  },
};
