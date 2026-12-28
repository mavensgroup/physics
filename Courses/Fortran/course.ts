import type { CourseInfo } from "../../src/studio/types";

export default {
  id: "fortran-2018", // part of the web address and of students' saved work: never change it
  code: "PHYS · Computational",
  level: "B.Sc. (Hons.) / M.Sc.",
  title: "Computational Physics",
  subtitle:
    "With Fortran 2018. Learn to turn a physics problem into a working program: plan the algorithm, write clear modern code, and judge how far to trust the numbers that come out.",

  reading: [
    {
      file: "fortran.pdf",
      title: "Computational Physics",
      subtitle: "With Fortran 2018. New chapters are added as they are written.",
      web: [1, 2, 3, 4, 5, 6, 7, 8, 9], // chapters that are web pages too
    },
  ],

  // Programs to run on Google Colab. colab/programs.mjs lists them; npm run check makes the notebooks
  notebooks: {
    folder: "https://colab.research.google.com/github/mavensgroup/physics/blob/main/Courses/Fortran/colab",
    chapters: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  },

  references: [
    {
      id: "metcalf",
      short: "Metcalf, Reid, Cohen and Bader",
      authors: "M. Metcalf, J. Reid, M. Cohen and R. Bader",
      title: "Modern Fortran Explained: Incorporating Fortran 2018",
      edition: "Oxford University Press, 2018",
      note: "The standard reference for the language, written by members of the standards committee.",
      caution: "a reference more than a first course. Read the notes first, then look things up here.",
    },
    {
      id: "higham",
      short: "Higham",
      authors: "N. J. Higham",
      title: "Accuracy and Stability of Numerical Algorithms",
      edition: "2nd edition, SIAM, 2002",
      note: "Rounding errors, and how to keep them from spoiling a result. The notes follow its conventions for the unit roundoff.",
      caution: "written for numerical analysts, and demanding for a first reading.",
    },
    {
      id: "monte-carlo",
      short: "Banerjee, Monte Carlo",
      authors: "R. Banerjee",
      title: "Monte Carlo Methods for Physicists",
      edition: "online lecture notes, MAVENs Group, 2026",
      href: "https://mavens-group.github.io/lectures/2026-05-mc/",
      note: "Further reading once you can program: random sampling, the Metropolis algorithm and the Ising model. Its examples are in Python.",
    },
  ],

  units: [
    {
      id: "why-computation",
      number: "Chapter 1",
      title: "Why Computational Physics? Algorithms, Languages and Silicon",
      summary:
        "Why simulation is the third pillar of physics, a first calculation by hand, how to plan an algorithm before typing it, a pendulum that breaks the formula, why a compiled language, and how the machine keeps a whole number.",
      chapter: 1,
      furtherStudy: [{ book: "metcalf", where: "Ch. 1" }],
    },
    {
      id: "program-anatomy",
      number: "Chapter 2",
      title: "The Anatomy of a Fortran Program",
      summary:
        "A first program, variables, input and output, arithmetic and the built-in functions, then portable kinds, IEEE 754 rounding and derived types.",
      chapter: 2,
      furtherStudy: [
        { book: "metcalf", where: "Ch. 2–3" },
        { book: "higham", where: "Ch. 1–2" },
      ],
    },
    {
      id: "branching",
      number: "Chapter 3",
      title: "Branching: Programs That Choose",
      summary:
        "Conditions, choosing one path or many with if and select case, decisions inside decisions, turning away bad input, and testing every path of a program.",
      chapter: 3,
      furtherStudy: [{ book: "metcalf", where: "Ch. 4" }],
    },
    {
      id: "loops",
      number: "Chapter 4",
      title: "Loops: Programs That Repeat",
      summary:
        "Counting with do, adding up, repeating while something is true, leaving a loop early, loops inside loops, and letting time run step by step.",
      chapter: 4,
      furtherStudy: [{ book: "metcalf", where: "Ch. 4" }],
    },
    {
      id: "arrays",
      number: "Chapter 5",
      title: "Arrays: Many Numbers, One Name",
      summary:
        "Lists and tables in one variable, calculating with all of it at once, heat along a rod, matrices, arrays that grow, picking out elements, and lists of bodies.",
      chapter: 5,
      furtherStudy: [{ book: "metcalf", where: "Ch. 7" }],
    },
    {
      id: "procedures",
      number: "Chapter 6",
      title: "Functions and Subroutines: One Job, One Name",
      summary:
        "Writing your own functions and subroutines, what happens in a call, intent, local variables, arrays as arguments, building a program from tested pieces, and recursion.",
      chapter: 6,
      furtherStudy: [{ book: "metcalf", where: "Ch. 5" }],
    },
    {
      id: "modules",
      number: "Chapter 7",
      title: "Modules: Write It Once, Use It Everywhere",
      summary:
        "Keeping procedures, constants and types in modules, building a program from several files, what to show and what to hide, vectors with their own operators, and handing a function to a procedure.",
      chapter: 7,
      furtherStudy: [{ book: "metcalf", where: "Ch. 5" }],
    },
    {
      id: "files",
      number: "Chapter 8",
      title: "Files: Results That Stay",
      summary:
        "Writing results to files and reading them back, how many digits to keep, finding the bad lines in real data, a crystal from a file, settings with names, and binary files.",
      chapter: 8,
      furtherStudy: [{ book: "metcalf", where: "Ch. 10–12" }],
    },
    {
      id: "memory",
      number: "Chapter 9",
      title: "Memory: Room That Comes and Goes",
      summary:
        "Arrays that grow while the program runs, types that carry their own arrays, how data travels between procedures, a first simulated magnet, and pointers: for things that are shared, joined or chosen while the program runs.",
      chapter: 9,
      furtherStudy: [{ book: "metcalf", where: "Ch. 6" }],
    },
  ],
} satisfies CourseInfo;
