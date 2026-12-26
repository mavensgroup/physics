import type { CourseInfo } from "../../src/studio/types";

export default {
  id: "classical-mechanics", // part of the web address and of students' saved work: never change it
  code: "PHYS · Core",
  level: "B.Sc. (Hons.) / M.Sc.",
  title: "Classical Mechanics",
  subtitle:
    "From Newtonian breakdown to Lagrangian symmetries, Hamiltonian phase-space geometry, rigid-body rotations, and Special Relativity — paired with interactive demos and numerical workbenches.",

  // PDFs in this folder. Each unit's "Read Chapter ..." link opens the first one.
  reading: [
    {
      file: "cmech.pdf",
      title: "Classical Mechanics Lecture Notes",
      subtitle: "Units 1–5 with worked examples, exercises, and answers at the back.",
      web: [1, 2, 3], // chapters that are web pages too
    },
  ],

  // In order: the first is u1 in the file names, the second u2, and so on.
  units: [
    {
      id: "newton", // the web address of its practice questions
      number: "Unit 1",
      title: "Recapitulation: What Newton Gives Us (and Where It Breaks)",
      summary:
        "Inertial frames, Galilean invariance, variable-mass traps, systems of particles, and why free-body diagrams turn hostile on coupled constraints.",
      chapter: 1,
    },
    {
      id: "lagrangian",
      number: "Unit 2",
      title: "The Lagrangian Formulation & Central Forces",
      summary:
        "Holonomic vs. non-holonomic constraints, virtual δr vs. real dr, D'Alembert's principle, Noether's theorem, Jacobi integral h vs. E, and Bertrand's central-force orbits.",
      chapter: 2,
    },
    {
      id: "hamiltonian",
      number: "Unit 3",
      title: "Hamiltonian Mechanics, Phase Space & Liouville's Theorem",
      summary:
        "Legendre transforms, canonical transformations, Poisson brackets, symplectic phase-space area conservation, and Hamilton–Jacobi theory.",
      chapter: 3,
      alsoShow: ["u2-3"], // Kepler orbits belong to Unit 2, but are useful here too
    },
    {
      id: "relativity",
      number: "Rigid Body & Relativity",
      title: "3D Rotations, Euler Angles & Special Relativity",
      summary:
        "SO(3) direction cosines, Proper Euler (ZXZ) vs. Tait–Bryan (ZYX), Line of Nodes, gimbal-lock singularities, Lorentz transformations, and Minkowski spacetime.",
      chapter: 4,
      chapterTopic: "Relativity",
    },
  ],
} satisfies CourseInfo;
