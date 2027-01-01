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
      title: "Lecture Notes",
      subtitle: "To print, or to read offline",
      web: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], // chapters that are web pages too
    },
  ],

  // Programs to run on Google Colab. colab/programs.mjs lists them; npm run check makes the notebooks
  notebooks: {
    folder: "https://colab.research.google.com/github/mavensgroup/physics/blob/main/Courses/Fortran/colab",
    chapters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  },

  // "Can you catch the AI?" at the top of the page: a question from pc_u3.tex, and its first wrong step
  catchTheAI: { unit: "branching", question: "An experiment that always agrees", wrongStep: 2 },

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
      id: "nr",
      short: "Numerical Recipes",
      authors: "W. H. Press, S. A. Teukolsky, W. T. Vetterling and B. P. Flannery",
      title: "Numerical Recipes: The Art of Scientific Computing",
      edition: "3rd edition, Cambridge University Press, 2007",
      note: "The companion for the second part, on methods: what each one does, when it fails, and which to choose. This edition has its programs in C++; earlier ones are in Fortran 77 and Fortran 90.",
      caution: "its programs are under copyright and may not simply be copied into your own. Learn the method there, then write it yourself or use a library such as LAPACK.",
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
      href: "https://mavens-group.github.io/mc-notes/",
      note: "Further reading once you can program: random sampling, the Metropolis algorithm and the Ising model. Its examples are in Python.",
    },
    {
      id: "progit",
      short: "Chacon and Straub, Pro Git",
      authors: "S. Chacon and B. Straub",
      title: "Pro Git",
      edition: "2nd edition, Apress, 2014, free online",
      href: "https://git-scm.com/book/en/v2",
      note: "All about Git, from the first commit to large projects. The first two chapters are enough for a long time.",
    },
  ],

  // Under the list of chapters. Change it when a new chapter is published
  toCome:
    "Still to come: objects and calculations on many processors, and then Part II, the methods: derivatives and integrals, roots, differential equations, systems of linear equations, Fourier transforms, and simulations with random numbers.",

  units: [
    {
      id: "why-computation",
      number: "Chapter 1",
      title: "Why Computational Physics? Algorithms, Languages and Silicon",
      summary:
        "Why simulation is the third pillar of physics, a first calculation by hand, how to plan an algorithm before typing it, a pendulum that breaks the formula, why a compiled language, and how the machine keeps a whole number.",
      inClass: {
        title: "A finer step for the pendulum",
        question: [
          "A pendulum is let go at 120°. The program finds the new angle first, and then the new speed, in steps of 0.01 s. After about 10 seconds the pendulum goes over the top, although nobody has pushed it.",
          "You make the step ten times smaller and change nothing else. When does it go over the top now?",
        ],
        choices: [
          "Again after about 10 seconds",
          "Later, after about 90 seconds",
          "Never, the fault is gone",
        ],
      },
      chapter: 1,
      furtherStudy: [{ book: "metcalf", where: "Ch. 1" }],
    },
    {
      id: "program-anatomy",
      number: "Chapter 2",
      title: "Variables: What Fits in the Box",
      summary:
        "A first program, variables, input and output, arithmetic and the built-in functions, then portable kinds, IEEE 754 rounding and derived types.",
      inClass: {
        title: "A hundred million times one",
        question: [
          "This program adds 1 to x, a hundred million times. What does it print?",
        ],
        code: `real(real32) :: x
integer :: i

x = 0.0_real32
do i = 1, 100000000
  x = x + 1.0_real32
end do
write (*, '(f0.1)') x`,
        choices: [
          "16777216.0, most are lost",
          "99999992.0, a few are lost",
          "100000000.0, as it should",
        ],
      },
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
      inClass: {
        title: "What is minus three?",
        question: [
          "The program asks whether a number is even or odd. It works for 1, 2, 3 and 4. What does it print for n = -3?",
        ],
        code: `select case (mod(n, 2))
case (0)
  write (*, '(a)') "even"
case (1)
  write (*, '(a)') "odd"
case default
  write (*, '(a)') "neither"
end select`,
        choices: [
          "even",
          "odd",
          "neither",
        ],
      },
      chapter: 3,
      furtherStudy: [{ book: "metcalf", where: "Ch. 4" }],
    },
    {
      id: "loops",
      number: "Chapter 4",
      title: "Loops: Programs That Repeat",
      summary:
        "Counting with do, adding up, repeating while something is true, leaving a loop early, loops inside loops, and letting time run step by step.",
      inClass: {
        title: "How long until twenty?",
        question: [
          "Add 1 + 1/2 + 1/3 + 1/4 and so on, in a loop, until the sum is larger than 20.",
          "About how many terms does the loop need?",
        ],
        choices: [
          "About three hundred million",
          "About two million",
          "About five thousand",
        ],
      },
      chapter: 4,
      furtherStudy: [{ book: "metcalf", where: "Ch. 4" }],
    },
    {
      id: "arrays",
      number: "Chapter 5",
      title: "Arrays: Many Numbers, One Name",
      summary:
        "Lists and tables in one variable, calculating with all of it at once, heat along a rod, matrices, arrays that grow, picking out elements, and lists of bodies.",
      inClass: {
        title: "More coins, fairer coins?",
        question: [
          "You throw 100 coins and count heads and tails. The two counts differ by about 8, on average over many tries.",
          "Now you throw a million coins. What happens to the difference between the two counts?",
        ],
        choices: [
          "It shrinks towards zero",
          "It grows to several hundred",
          "It stays at about 8",
        ],
      },
      chapter: 5,
      furtherStudy: [{ book: "metcalf", where: "Ch. 7" }],
    },
    {
      id: "procedures",
      number: "Chapter 6",
      title: "Functions and Subroutines: One Job, One Name",
      summary:
        "Writing your own functions and subroutines, what happens in a call, intent, local variables, arrays as arguments, building a program from tested pieces, and recursion.",
      inClass: {
        title: "How many calls?",
        question: [
          "A function finds a Fibonacci number by calling itself twice. How often does it run in all, if you ask for fib(40)?",
        ],
        code: `recursive function fib(n) result(f)
  integer, intent(in) :: n
  integer(int64) :: f

  if (n <= 1) then
    f = n
  else
    f = fib(n - 1) + fib(n - 2)
  end if
end function fib`,
        choices: [
          "About eighty times",
          "About two thousand times",
          "About three hundred million times",
        ],
      },
      chapter: 6,
      furtherStudy: [{ book: "metcalf", where: "Ch. 5" }],
    },
    {
      id: "modules",
      number: "Chapter 7",
      title: "Modules: Write It Once, Use It Everywhere",
      summary:
        "Keeping procedures, constants and types in modules, building a program from several files, what to show and what to hide, vectors with their own operators, and handing a function to a procedure.",
      inClass: {
        title: "The heavy skydiver",
        question: [
          "Two skydivers jump from 3000 m and do not open their parachutes. Both have the same size and shape, but one has a mass of 80 kg and the other 160 kg. The program knows gravity and the resistance of the air.",
          "The lighter one needs about 53 seconds to the ground. And the heavier one?",
        ],
        choices: [
          "Also about 53 seconds",
          "About 40 seconds",
          "About 27 seconds",
        ],
      },
      chapter: 7,
      furtherStudy: [{ book: "metcalf", where: "Ch. 5" }],
    },
    {
      id: "files",
      number: "Chapter 8",
      title: "Files: Results That Stay",
      summary:
        "Writing results to files and reading them back, how many digits to keep, finding the bad lines in real data, a crystal from a file, settings with names, and binary files.",
      inClass: {
        title: "The power fails after three hours",
        question: [
          "A long calculation opens a file at the start. Once a minute it writes one short line of results. It never closes the file, because it is not finished yet.",
          "After three hours the power fails. That was 180 lines. What do you find in the file?",
        ],
        choices: [
          "No lines at all",
          "All but the last line",
          "All the 180 lines",
        ],
      },
      chapter: 8,
      furtherStudy: [{ book: "metcalf", where: "Ch. 10–12" }],
    },
    {
      id: "memory",
      number: "Chapter 9",
      title: "Memory: Room That Comes and Goes",
      summary:
        "Arrays that grow while the program runs, types that carry their own arrays, how data travels between procedures, a first simulated magnet, and pointers: for things that are shared, joined or chosen while the program runs.",
      inClass: {
        title: "A cold chain",
        question: [
          "A ring of a thousand spins starts with all of them up. Neighbours want to agree. The temperature is low: at T = 0.5 a spin inside a row of equal ones turns over about three times in ten thousand tries.",
          "You wait for thousands of sweeps, and then take the average over a long time. How strongly is the chain magnetised?",
        ],
        choices: [
          "Hardly at all",
          "About one half",
          "Almost fully",
        ],
      },
      chapter: 9,
      furtherStudy: [{ book: "metcalf", where: "Ch. 6" }],
    },
    {
      id: "debugging",
      number: "Chapter 10",
      title: "When It Goes Wrong: Finding Faults in Minutes",
      summary:
        "Reading a crash report, catching the first NaN, narrowing down a wrong result by halves, tests that stay, finding out where the time goes, and Git: the way back to the version that worked.",
      inClass: {
        title: "The fault in a larger crystal",
        question: [
          "The faulty program of the notes finds 9.188 neighbours for each copper atom, and 12 is right. Its crystal has 4 small cubes along each edge.",
          "You run the same faulty program for a crystal with 40 cubes along each edge. What does it say?",
        ],
        choices: [
          "Again about 9.2",
          "Almost 12",
          "Much less than 9",
        ],
      },
      chapter: 10,
      furtherStudy: [{ book: "progit", where: "Ch. 1–2" }],
    },
  ],
} satisfies CourseInfo;
