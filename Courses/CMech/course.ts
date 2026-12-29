import type { CourseInfo } from "../../src/studio/types";

export default {
  id: "classical-mechanics", // part of the web address and of students' saved work: never change it
  code: "PHYS · Core",
  level: "B.Sc. (Hons.) / M.Sc.",
  title: "Classical Mechanics",
  subtitle:
    "Why does a thrown book turn itself over, and who pays for the energy of a bead on a spinning wire? Start from F = ma, see where it gets stuck, and learn a better way to ask.",

  // "Can you catch the AI?" at the top of the page: a question from pc_u1.tex, and its first wrong step
  catchTheAI: { unit: "newton", question: "The railcar in the rain", wrongStep: 2 },

  // PDFs in this folder. Each unit's "Read notes" card opens the first one.
  reading: [
    {
      file: "cmech.pdf",
      title: "Lecture Notes",
      subtitle: "To print, or to read offline",
      web: [1, 2, 3, 4, 5, 6], // chapters that are web pages too
    },
  ],

  // The course's books. Units point to them by id, under furtherStudy. Chapter numbers belong to these editions.
  references: [
    {
      id: "akr",
      short: "Raychaudhuri",
      authors: "A. K. Raychaudhuri",
      title: "Classical Mechanics: A Course of Lectures",
      edition: "Oxford University Press, 1983",
      note: "Short lectures from Calcutta University that go straight to the physics. A good companion to the whole course.",
    },
    {
      id: "taylor",
      short: "Taylor",
      authors: "J. R. Taylor",
      title: "Classical Mechanics",
      edition: "University Science Books, 2005",
      note: "The gentlest of these books, with every step explained. A good first choice for B.Sc. students.",
    },
    {
      id: "goldstein",
      short: "Goldstein",
      authors: "H. Goldstein, C. Poole and J. Safko",
      title: "Classical Mechanics",
      edition: "3rd edition, Addison-Wesley, 2002",
      note: "The standard M.Sc. text and the fullest reference here. Our Euler angles follow its convention.",
    },
    {
      id: "landau",
      short: "Landau and Lifshitz",
      authors: "L. D. Landau and E. M. Lifshitz",
      title: "Mechanics (Course of Theoretical Physics, Vol. 1)",
      edition: "3rd edition, Butterworth-Heinemann, 1976",
      note: "Deep and very brief: it starts from the principle of least action and builds everything on symmetry.",
      caution: "not a first book for B.Sc. students. It leaves many steps to the reader. Learn a topic from the notes, Raychaudhuri or Taylor first, then come here for a deeper view of it.",
    },
  ],

  // In order: the first is u1 in the file names, the second u2, and so on.
  units: [
    {
      id: "newton", // the web address of its practice questions
      number: "Chapter 1",
      title: "Recapitulation: What Newton Gives Us (and Where It Breaks)",
      summary:
        "Inertial frames, Galilean invariance, variable-mass traps, systems of particles, and why free-body diagrams turn hostile on coupled constraints.",
      chapter: 1,
      furtherStudy: [
        { book: "akr", where: "Ch. 1" },
        { book: "taylor", where: "Ch. 1–4" },
      ],
    },
    {
      id: "lagrangian",
      number: "Chapter 2",
      title: "The Lagrangian Formulation & Central Forces",
      summary:
        "Holonomic vs. non-holonomic constraints, virtual δr vs. real dr, D'Alembert's principle, Noether's theorem, Jacobi integral h vs. E, and Bertrand's central-force orbits.",
      chapter: 2,
      furtherStudy: [
        { book: "akr", where: "Ch. 2–5 and 10" },
        { book: "goldstein", where: "Ch. 1–3" },
        { book: "landau", where: "Ch. I–III" },
      ],
    },
    {
      id: "hamiltonian",
      number: "Chapter 3",
      title: "Hamiltonian Mechanics, Phase Space & Liouville's Theorem",
      summary:
        "Legendre transforms, canonical transformations, Poisson brackets, symplectic phase-space area conservation, and Hamilton–Jacobi theory.",
      chapter: 3,
      alsoShow: ["u2-3"], // Kepler orbits belong to Chapter 2, but are useful here too
      furtherStudy: [
        { book: "goldstein", where: "Ch. 8–10" },
        { book: "akr", where: "Ch. 8, 9 and 11–14" },
        { book: "landau", where: "Ch. VII" },
      ],
    },
    {
      id: "rigid-body",
      number: "Chapter 4",
      title: "Rigid Body Dynamics & Rotating Frames",
      summary:
        "Degrees of freedom, SO(3) and Euler angles, the inertia tensor and principal axes, Euler's equations, the tennis-racket flip, the heavy top, and Coriolis forces on the rotating Earth.",
      chapter: 4,
      furtherStudy: [
        { book: "goldstein", where: "Ch. 4–5" },
        { book: "akr", where: "Ch. 7 and 20–23" },
        { book: "landau", where: "Ch. VI" },
      ],
    },
    {
      id: "relativity",
      number: "Chapters 5–6", // chapters 5 and 6 of the notes; files are still u5
      title: "Special Relativity",
      summary:
        "Galilean relativity and the ether, the Michelson–Morley experiment, Einstein's postulates, Lorentz transformations, and relativistic momentum and energy.",
      chapter: [5, 6],
      furtherStudy: [
        { book: "taylor", where: "Ch. 15" },
        { book: "goldstein", where: "Ch. 7" },
        { book: "akr", where: "Ch. 19" },
      ],
    },
  ],
} satisfies CourseInfo;
