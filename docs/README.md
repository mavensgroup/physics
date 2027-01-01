# Your courses

Everything you write is in `Courses/`, one folder per course, and nothing else is there. This page has two parts: **how to** change things, and the
**design principles** that every course follows. The principles are written for all courses, not only for the first one.

- [How to](#how-to): [files](#files) · [everyday tasks](#everyday-tasks) · [a new course](#a-new-course) · [writing questions](#writing-questions)
- [Design principles](#design-principles): [the parts of a course](#1-the-parts-of-a-course) ·
  [where each question lives](#2-where-each-question-lives) · [questions](#3-questions) · [answers](#4-answers) ·
  [exam practice](#5-exam-practice) · [demos and workbenches](#6-demos-and-workbenches) ·
  [correctness](#7-correctness) · [the look of the site](#8-the-look-of-the-site) ·
  [checklist](#9-checklist-for-a-new-unit)

# How to

## Files

The file names tell the site where things go.

```text
Courses/
└── CMech/
    ├── course.ts                 Titles, summaries and the list of units
    ├── cmech.pdf                 The lecture notes
    ├── demo_u1-1_....ts          Chapter 1, first demo or workbench
    ├── demo_u2-1_....ts          Chapter 2, first
    ├── demo_u2-2_....ts          Chapter 2, second
    ├── pc_u1.tex                 Chapter 1, practice questions
    ├── pc_u2.tex                 Chapter 2, practice questions
    ├── cover.ts                  The figure at the top of the course page, and its caption
    ├── colab/                    Programs to run on Google Colab. Edit programs.mjs; the notebooks are made for you
    ├── class/                    Private: one sheet for each chapter, for the teacher. Never published
    └── notes/                    Private: the LaTeX source of the notes. Never published
```

The words after the number (`_kepler-orbits`) are only for you.

## Everyday tasks

| To do this | Do this |
|---|---|
| Edit a question | Open `pc_u2.tex` |
| Add questions to a unit | Create `pc_u3.tex` |
| Add a demo | Create `demo_u2-4_any-name.ts`. [DEMO_GUIDE.md](DEMO_GUIDE.md) explains everything, with a working example |
| Change the books | Open `course.ts`: `references` for the course, `furtherStudy` for a unit |
| Change a title or summary | Open `course.ts` |
| Ask a question for class | `inClass` in `course.ts`, one for each unit. **Never write the answer anywhere in the course except in `class/`:** all the rest is public. Choices are of similar length, and the right one is not always in the same place |
| Change "Can you catch the AI?" on the course page | `catchTheAI` in `course.ts`: the unit's `id`, the title of one of its audit questions, and the number of the first wrong step. Without it, the page has no such card |
| Say what is still to come in a course | `toCome` in `course.ts`. It stands under the list of chapters. Change it when a new chapter is published |
| Update the notes | Compile in `notes/`. `npm run dev` and `npm run check` copy the new PDF here |
| Make a chapter a web page too | Add its number to `web: [1, 2, 3, 4, 5, 6]` in `course.ts`, then run `npm run check` |
| Add a program to a Colab notebook | Add it to `colab/programs.mjs`, then run `npm run check` |
| Change a card on the Lectures & Courses page | That page is the only list of courses, and it belongs to the group's website: `webpage/data/lectures.yaml` there |
| Start a course | `npm run new-course -- MMP "Mathematical Physics"`. See [a new course](#a-new-course) |
| Change the look of the books | Open `book-style/coursebook.sty`. It changes every book |

Then, in the `course-hub` folder:

```bash
npm run dev      # see it on your computer
npm run check    # tells you in plain words if a file is misnamed or a formula is broken
git add -A && git commit -m "What changed" && git push     # publish
```

**`Courses/` is public** once you push, except for `notes/` and `class/`, which stay on your computer. That also means GitHub is not
a backup of them. Never run `git clean -x` here: it would delete them.

**Never change an `id`** after students have started. It is part of the web address and of their saved work.

## A new course

```bash
npm run new-course -- MMP "Mathematical Physics"             # a book without programs
npm run new-course -- Python "Physics in Python" python      # a book with programs in this language
```

This makes `Courses/MMP/` with a `course.ts`, a book in `notes/` that compiles, and its first chapter. On the web and in
print it looks like every other course from the first minute, because both looks live in one place:

- **The web page** comes from the shared template in `src/studio/`. A course only fills in `course.ts`.
- **The book** begins with `\usepackage{coursebook}`, or `\usepackage[code=fortran]{coursebook}` if it has programs. The
  page, fonts, colours, boxes, headings and flowcharts are in `book-style/coursebook.sty`. Under that line a book has only what
  belongs to its subject, such as its macros and its bibliography.

**Never copy a preamble from another book, and never change the look in one book only.** `npm run check` stops if a book
does not use the shared file. After a change in `coursebook.sty`, compile every book and look at it.

**[NEW_COURSE.md](NEW_COURSE.md) explains every step by hand,** from an empty folder to the published course, and what to do
when something goes wrong.

Still to do by hand: the opening figure in `cover.ts` (copy one from another course; the figure must come from real
physics), and the card on the Lectures & Courses page.

**On a new computer,** run `npm run latex-setup` once. It puts a link into your own `texmf` folder, so that LaTeX finds
`coursebook.sty` from any folder and any editor. The file itself stays here, with its history. To send a book to somebody
else, or to Overleaf, put a copy of `coursebook.sty` beside it.

## References and further study

Every course lists its books once in `course.ts`, and every unit says where to read more. The site shows the list under
**References**, and a **Further study** line under each unit and at the end of its chapters.

```ts
references: [
  {
    id: "goldstein",
    short: "Goldstein",                  // how units name it
    authors: "H. Goldstein, C. Poole and J. Safko",
    title: "Classical Mechanics",
    edition: "3rd edition, Addison-Wesley, 2002",
    note: "What it is good for.",
    caution: "who should wait before using it, and why.",   // only if needed
  },
],
units: [
  { /* ... */ furtherStudy: [{ book: "goldstein", where: "Ch. 4–5" }] },
],
```

- **Choose the one to three books that suit the unit best,** the best one first. Don't list every book everywhere.
- **Take chapter numbers from the book itself,** and give the edition: they change between editions.
- **Warn students** about a book that is too hard as a first one.
- `npm run check` reminds you of a course without references or a unit without further study, and stops if a unit names a
  book that isn't listed.

## Chapters as web pages

You write only LaTeX. When the notes change, `npm run check` and `npm run dev` remake the chapters listed under `web` in
`course.ts`, on your computer, and put them into `web/<course>/`, outside `Courses/`. Never edit them there. They need `pdflatex`. The PDF is still yours to compile.

- **Numbers match the PDF.** They are compared with LaTeX's own, and a difference stops the check.
- **Nothing is lost quietly.** A command the reader doesn't know stops the check with its file and line.
- **Your source stays private.** Only the finished page and drawings are published, never the comments.
- **The result is fixed.** A script makes the pages, `scripts/notes.mjs`, with no AI involved. A page changes only when the
  notes or the script change.
- For now, figures must be drawn in TikZ.
- Code in `minted` and `\mnt`, listings with their captions, and footnotes all work.

A unit with more than one chapter lists them in `course.ts`, as in `chapter: [5, 6]`, and gets a "Read Chapter" card for
each.

### To do: make this fully automatic

So far the script has learnt all six chapters of Classical Mechanics and five of Fortran. Each new chapter may use LaTeX it doesn't know. Once
more chapters have been read, turn it into a tool that converts any course's notes without help:

- [x] Read all six chapters of Classical Mechanics
- [ ] Add image files (`\includegraphics`), options for lists, and citations
- [ ] Take box styles and their names from the preamble, not from a list in the script
- [ ] Compare the words of every page with the PDF inside `npm run check`; so far this was done separately
- [ ] List everything unknown in a chapter at once, not one item at a time
- [x] Try it on the notes of a second course

## Writing questions

```latex
\begin{questions}{Test yourself}
\begin{question}[audit]{A short title}      % conceptual, audit, lab, try or exam
Text with $formulas$, \emph{emphasis} and
\[ \text{displayed formulas}. \]
\begin{steps}  \item What the AI wrote.  \end{steps}
\begin{parts}  \item Parts (a), (b), ... \end{parts}
\begin{choices}\item Multiple choice.    \end{choices}
\begin{answer}
Every question needs an answer.
\end{answer}
\end{question}
\end{questions}
```

Code goes in `\texttt{...}`, `\mnt{...}` or a `minted` block, as in the notes.

`\vb`, `\vu`, `\dd`, `\dv`, `\pdv`, `\grad`, `\lag`, `\ham`, `\act` and `\pbr` work as in the notes, without starred or
optional forms. `\units{m}` sets a unit inside a formula. Anything the page can't show, such as `\ref`, is reported with
its file and line. New macros go in `src/studio/mathMacros.json`.

# Design principles

## 1. The parts of a course

Each part has one job. If two parts do the same job, remove one.

| Part | Its job |
|---|---|
| **Lecture notes** (PDF) | The full argument: motivation, derivations and worked examples |
| **Demo** | Show one idea in class, in three to five guided steps, ending in one concept check. It starts paused |
| **Workbench** | Let a student predict first, then test the prediction, then read the explanation, then record what happened |
| **Question for class** | One for each chapter, on the course page. The student guesses at home and gives a reason. The answer is not on the site: it is settled in class. In lecture view the page is the slide for the vote |
| **Class sheet** (private) | One page per chapter, for the teacher: a flaw to find that is not on the site, a prediction to vote on, two minutes of argument, the demo with its settings, and the point to end on |
| **Practice questions** | One page per unit: all practice and exercises, from drills to exam questions |

## 2. Where each question lives

**The hub is the natural place for practice and exercises. An exercise in the PDF has to earn its place.**
This holds for every course, including ones not yet written.

- **Here, on the hub:** drills, derivations and calculations for practice, programming and numerical work, conceptual
  questions, "audit this AI solution", modelling labs and exam practice.
- **In the lecture notes:** only an exercise the reader has to do at that point, because what follows builds on it.
  A chapter may have none. Worked examples stay in the notes.
- **No question in both.** Where the notes lose one, a line there points to it by its title. So don't rename a question
  without changing that line.

## 3. Questions

**Two sections per unit:** *Test yourself* (conceptual, then audit, then lab, then try), then *Exam practice*.

| Kind | What it tests | What makes a good one |
|---|---|---|
| `conceptual` | Can they reason without a long calculation? | A limiting case, a classification, a sketch, or "what changes if ...?" |
| `audit` | Can they judge a fluent wrong solution? | Numbered steps with the error in a definite place. The student finds the step, exposes it with a test, and repairs it |
| `lab` | Can they trust their own simulation? | AI and Python allowed. Marked on checks: known limits, conserved quantities, smaller time steps |
| `try` | Can they measure it, with a phone and things from home? | Work that no AI can do for them: raw numbers, a photo or a clip, an estimate of the error, and a comparison with theory. The effect is large enough for a phone to resolve |
| `exam` | Can they do it quickly and exactly? | See [exam practice](#5-exam-practice) |

Every question must:

1. **Be complete.** State every condition the answer uses: gravity or none, starting from rest, rolling or sliding,
   where an angle is measured from, what is held constant.
2. **Describe a situation where the effect really happens.** Don't ask about the work done by a force that is zero.
3. **Need no figure.** If words can't fix the geometry, choose another problem.
4. **Test one idea,** and have a title that names the situation without giving away the answer.
5. **Use the notation and conventions of the notes.**

## 4. Answers

1. **Give the result first, then the reason.** For multiple choice, `\textbf{(b)}` and why.
2. **Show the step that matters.** Leave out routine algebra.
3. **Add a check** where one exists: a limit, the dimensions, a second method, a conserved quantity.
4. **For an audit, always three parts:** the wrong step, a *Test* that exposes it, the *Repair*.
5. **For a lab, say what a correct program shows,** with a number to compare with. Name the trap that gives a convincing
   wrong result.
6. **For a "try it yourself", say what a good measurement shows, what usually spoils it, and how to tell.** Work out the expected values first, and the size of effect that a phone can resolve.
7. **Say when it holds.** If a formula is approximate, state the range.
8. **Round correctly,** and to the figures given in the question.
9. **An attempt comes first.** The page asks for "Your answer, or your first step" and opens the answer after it, or through "I'm stuck, show me". What a student writes stays in their browser, kept by the question's title: another reason not to rename one.
10. **Give tall formulas their own line.** Within a sentence, write $a/b$: stacked fractions collide with the line above.

## 5. Exam practice

The level and style are those of CSIR-NET, GATE, JEST, TIFR and IIT-JAM: short, exact, one idea with a twist.

- **Always original.** Study past papers for the *ideas* they test. Never copy a question, its numbers or its wording.
- **Cover the ideas, not the papers.** List what past papers ask about a unit, mark what the notes and this page already
  cover, and write questions for the gaps.
- **Wrong choices come from real mistakes,** such as a lost factor, the wrong moment of inertia, or sliding in place of
  rolling. When it teaches something, the answer says which mistake leads to which choice.
- **Exactly one choice is right.** Check that no other is right under another reasonable reading.
- **Mix the types:** multiple choice, a numerical answer, and a short derivation.
- **Never trust a published answer key.** Many on the internet are wrong. Solve the problem yourself first.

## 6. Demos and workbenches

How to build one, with a working example and a test script: **[DEMO_GUIDE.md](DEMO_GUIDE.md)**.

**A demo contains physics only.** It never sets a colour, a size or a layout, and never gets a page of its own. If it
looks wrong, fix the shared template, never the demo.

1. **Real physics, always.** Every force, energy and arrow on the screen is calculated from the equations. Never put in a
   number because it looks good.
2. **Meters measure.** Never print a value that is "known" to be zero or constant. Calculate it and let it come out so.
3. **Say what is not to scale.** Shrunken orbits, weak gravity or slow motion are fine if the caption says so.
4. **A slider does what its label says.** If it says eccentricity, the orbit has that eccentricity, whatever the other
   sliders do.
5. **Everything stays in view,** for every step, preset and slider position.
6. **The numerical method must be good enough for the claim.** A run that shows a conservation law must keep it for as
   long as it runs. Otherwise use smaller steps, more points, or end the run.
7. **When a method is meant to fail, give the true reason,** and check that reason too.
8. **Explain in the same words and symbols as the notes.** Presets and steps sit exactly on the slider's marks.
9. **The notes lead to it.** One line in the section it belongs to, just before the result is given away: a question, then an `\href` to the demo in the same form as the links to the practice questions. Once per demo, twice at most.

## 7. Correctness

`npm run check` finds broken files and formulas. **It cannot tell whether the physics is right.** For that, before
publishing:

**Every question**
- Solve it from the question alone, without looking at the answer. Then compare.
- Confirm it a second way: a limiting case, the dimensions, or a few lines of Python.
- Recalculate every number.
- For a lab, write the program and run it. Don't describe results that nobody has seen.

**Every demo**
- Compare it with an exact result, and compare conserved quantities at the start and the end.
- Try both ends of every slider, alone and together.
- Halve the time step. The result should not change.
- Read every sentence, quiz answer and caption as a claim, and test it.

**Work written with AI** gets the same checks. Fluent text is not evidence.

**When something is wrong,** look for the same mistake elsewhere: a demo, a question and the notes often share it.

## 8. The look of the site

- **Pages** are clean and quiet, in the manner of Apple's. **Buttons, sliders and menus** behave as in Material Design 3.
- It is an academic site. Nothing is decoration.
- **One template for all courses,** on the web and in print. A new course needs content, never new design.
- Colours and text sizes are set in one place, `src/styles/tokens.css`. Colours have fixed meanings in every figure.
- Every page works on a phone, in light and dark, and has a way back up.
- **Plain British English, short sentences.** Say what happens, not how impressive it is.

## 9. Checklist for a new unit

- [ ] The unit is in `course.ts`, with its chapter and its further study
- [ ] Ideas tested in past papers are listed, and compared with the notes
- [ ] *Test yourself* has at least one conceptual, one audit and one lab question, and a "try it yourself" where the topic allows
- [ ] *Exam practice* has about five to ten original questions of mixed types
- [ ] Every exercise left in the notes has earned its place; the rest are here
- [ ] No question repeats one in the notes, and the notes point to the questions here
- [ ] Every answer has been solved independently, and every number recalculated
- [ ] Every demo has been compared with an exact result, at both ends of every slider
- [ ] Looked at on a phone and a computer, in light and dark
- [ ] `npm run check` passes
