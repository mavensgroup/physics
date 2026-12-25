import type { CourseManifest } from "../studio/types";

export const classicalMechanicsCourse: CourseManifest = {
  id: "classical-mechanics",
  code: "PHYS · Core",
  level: "B.Sc. (Hons.) / M.Sc.",
  title: "Classical Mechanics",
  subtitle:
    "From Newtonian breakdown to Lagrangian symmetries, Hamiltonian phase-space geometry, rigid-body rotations, and Special Relativity — paired with interactive demos and numerical workbenches.",
  tags: ["Lecture Notes PDF", "Question Bank", "3 Concept Demos", "3 Workbenches"],
  demoCount: 3,
  workbenchCount: 3,
  resources: [
    {
      id: "notes",
      badge: "PDF · Full Book",
      title: "Classical Mechanics Lecture Notes",
      subtitle: "Units 1–5 complete notes with worked examples, conceptual checks, and numerical exercises.",
      href: "./courses/classical-mechanics/cmech.pdf",
    },
    {
      id: "qb-2027",
      badge: "PDF · Assessment",
      title: "Question Bank & Problem Set (Units 1–3)",
      subtitle: "Conceptual inspection questions, derivation audits, and numerical modeling labs.",
      href: "./courses/classical-mechanics/CMech_QB_2027.pdf",
    },
  ],
  units: [
    {
      number: "Unit 1",
      title: "Recapitulation: What Newton Gives Us (and Where It Breaks)",
      summary:
        "Inertial frames, Galilean invariance, variable-mass traps, systems of particles, and why free-body diagrams turn hostile on coupled constraints.",
      reading: { resourceId: "notes", destination: "chapter.1" },
      labIds: ["planetary-reference-frames"],
    },
    {
      number: "Unit 2",
      title: "The Lagrangian Formulation & Central Forces",
      summary:
        "Holonomic vs. non-holonomic constraints, virtual δr vs. real dr, D'Alembert's principle, Noether's theorem, Jacobi integral h vs. E, and Bertrand's central-force orbits.",
      reading: { resourceId: "notes", destination: "chapter.2" },
      labIds: ["virtual-vs-small-displacement", "virtual-work-rheonomic", "kepler-formalisms"],
    },
    {
      number: "Unit 3",
      title: "Hamiltonian Mechanics, Phase Space & Liouville's Theorem",
      summary:
        "Legendre transforms, canonical transformations, Poisson brackets, symplectic phase-space area conservation, and Hamilton–Jacobi theory.",
      reading: { resourceId: "notes", destination: "chapter.3" },
      labIds: ["liouville-phase-flow", "kepler-formalisms"],
    },
    {
      number: "Rigid Body & Relativity",
      title: "3D Rotations, Euler Angles & Special Relativity",
      summary:
        "SO(3) direction cosines, Proper Euler (ZXZ) vs. Tait–Bryan (ZYX), Line of Nodes, gimbal-lock singularities, Lorentz transformations, and Minkowski spacetime.",
      reading: { resourceId: "notes", destination: "chapter.4", topic: "Relativity" },
      labIds: ["euler-angles-gimbal"],
    },
  ],
  loadLabs: async () => {
    const mod = await import("../labs/classical-mechanics/index");
    return mod.CLASSICAL_MECHANICS_LABS;
  },
};
