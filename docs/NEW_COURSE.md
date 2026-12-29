# A new course, by hand

Everything that is needed for a new course and its book, step by step. The example is *Mathematical Physics*, in the folder
`MMP`. Write your own names in their place.

In a hurry? `npm run new-course -- MMP "Mathematical Physics"` does steps 1 to 4 for you.

[Once on each computer](#0-once-on-each-computer) · [folder](#1-the-folder) · [book](#2-the-book) ·
[chapter](#3-the-first-chapter) · [course page](#4-the-course-page) · [check](#5-check-and-look) ·
[opening figure](#6-the-opening-figure) · [practice, demos, notebooks](#7-practice-demos-notebooks) ·
[publish](#8-publish) · [later](#later) · [when it goes wrong](#when-it-goes-wrong)

## 0. Once on each computer

LaTeX must find the file with the look of all books, `book-style/coursebook.sty`. A link in your own `texmf` folder does
it. In the `course-hub` folder:

```bash
mkdir -p "$(kpsewhich -var-value TEXMFHOME)/tex/latex"
ln -s "$PWD/book-style" "$(kpsewhich -var-value TEXMFHOME)/tex/latex/coursebook"
kpsewhich coursebook.sty        # must print a path
```

You also need Node, `latexmk`, `pdflatex`, `pdftotext` and `pdftocairo`. Run `npm install` once in `course-hub`.

## 1. The folder

```bash
mkdir -p Courses/MMP/notes
```

`notes/` is private. Git ignores it, so your LaTeX source is never published. That also means that GitHub is **not** a
backup of it: make one yourself.

## 2. The book

`Courses/MMP/notes/mmp.tex`:

```latex
\documentclass[10pt]{scrbook}
\usepackage{coursebook}
\title{Mathematical Physics}
\author{Rudra Banerjee}
\affil{Department of Physics and Nanotechnology, SRMIST}

% Only what belongs to this subject: its macros, its bibliography
\newcommand{\lap}{\nabla^2}

\begin{document}
\frontmatter
\maketitle
\tableofcontents
\mainmatter
\include{u1}
\end{document}
```

- **A book with programs** begins with `\usepackage[code=fortran]{coursebook}`, or another language. Then `\mnt{...}` shows
  code in a line, and `minted` shows listings.
- **Never copy the preamble of another book, and never set a colour, a font or a box here.** The look belongs in
  `book-style/coursebook.sty`, where it changes every book at once.

## 3. The first chapter

One file for each chapter: `u1.tex`, `u2.tex` and so on. `Courses/MMP/notes/u1.tex`:

```latex
% LTeX: language=en-GB
\chapter{Fourier Series: Any Curve from Waves}
\label{chap:fourier}

Can you build a curve with corners from waves that have none?

\begin{whycare}{What This Chapter Unlocks}
After this chapter you will take a curve apart into waves, and put it together again.
\end{whycare}

\section{A Square Made of Sines}
\label{sec:square}

Add one sine after another:
\begin{equation}
	f(x) = \frac{4}{\pi} \sum_{n = 1, 3, 5, \dots} \frac{\sin nx}{n} .
	\label{eq:square}
\end{equation}

\noindent\cwarn{\textbf{Trap check (The corner that never fits):}}
Near the jump the sum in \eqnref{eq:square} always shoots too high, however many waves you take.
```

| Box or command | Use it for |
|---|---|
| `\begin{whycare}{Title}` | what the reader gains, at the start of a chapter |
| `\begin{example}[Title]\label{ex:...}` | a worked example |
| `\begin{theorem}[Title]\label{thm:...}` | a result that is used again |
| `\begin{intuition}{Title}` | a picture for the mind |
| `\begin{physapp}{Title}` | where it matters in physics |
| `\begin{advanced}{A Closer Look: ...}` | more depth. The main text never depends on it. Never call it advanced, and never tell students to skip it |
| `\noindent\cwarn{\textbf{Trap check (...):}}` | a typical mistake |
| `\begin{tikzpicture}[flowchart]` | a flowchart |

Refer with `\Cref{sec:square}` and `\eqnref{eq:square}`, never with a number that you typed. Drawings must be in TikZ.

Compile in `notes/`:

```bash
latexmk -pdf mmp.tex
latexmk -pdf -shell-escape mmp.tex      # a book with programs. The very first time, run it twice
```

LuaLaTeX works too (`latexmk -lualatex mmp.tex`). Stay with the same one for a book: line breaks differ a little between them.
*Classical Mechanics* is compiled with LuaLaTeX, *Computational Physics* with pdfLaTeX.

## 4. The course page

`Courses/MMP/course.ts`. It holds text only. The page itself comes from the shared template.

```ts
import type { CourseInfo } from "../../src/studio/types";

export default {
  id: "mathematical-physics", // the web address. Never change it once the course is published
  code: "PHYS · Core",
  level: "B.Sc. (Hons.) / M.Sc.",
  title: "Mathematical Physics",
  subtitle: "What the course is about, and what a student can do after it.",

  reading: [
    {
      file: "mmp.pdf", // the same name as the book in notes/
      title: "Lecture Notes",
      subtitle: "To print, or to read offline",
      web: [1], // chapters that are web pages too
    },
  ],

  references: [
    {
      id: "boas",
      short: "Boas",
      authors: "M. L. Boas",
      title: "Mathematical Methods in the Physical Sciences",
      edition: "3rd edition, Wiley, 2006",
      note: "What the book is good for.",
    },
  ],

  units: [
    {
      id: "fourier", // the web address of its practice questions. Never change it either
      number: "Chapter 1",
      title: "Fourier Series: Any Curve from Waves",
      summary: "What the chapter is about, in one or two sentences.",
      chapter: 1,
      furtherStudy: [{ book: "boas", where: "Ch. 7" }], // take chapter numbers from the book itself
    },
  ],
} satisfies CourseInfo;
```

## 5. Check and look

```bash
npm run check      # copies the PDF, makes the web chapters, and says in plain words what is wrong
npm run dev        # shows the site on your computer
```

`npm run check` puts `mmp.pdf` into the course folder, and the web chapters into `web/MMP/`. Never edit `web/` yourself. You will be reminded that there
is no `cover.ts` yet.

## 6. The opening figure

`Courses/MMP/cover.ts` is the drawing at the top of the course page. It traces itself once. Lines with the role `accent`
stand still, as the frame of reference; `primary` and `secondary` are drawn. **It must come from a real calculation,** and
the caption says what to notice. No colours and no sizes: the template chooses them.

```ts
import type { CourseCover, SketchLayer } from "../../src/studio/types";

// The figure at the top of the course page.

/** A square wave, and the sum of its first eight sine waves. */
function squareFromSines(): ReadonlyArray<SketchLayer> {
  const waves = [1, 3, 5, 7, 9, 11, 13, 15];
  const sum = (x: number) => (4 / Math.PI) * waves.reduce((s, n) => s + Math.sin(n * x) / n, 0);
  const steps = 900;
  return [
    { role: "accent", points: [[0, 0], [0, 1], [Math.PI, 1], [Math.PI, -1], [2 * Math.PI, -1], [2 * Math.PI, 0]] },
    {
      role: "primary",
      points: Array.from({ length: steps + 1 }, (_, i) => {
        const x = (i / steps) * 2 * Math.PI;
        return [x, sum(x)] as const;
      }),
    },
  ];
}

export default {
  caption:
    "A square built from eight sine waves. Near each jump the sum shoots too high. More waves make the peak narrower, but not lower.",
  sketch: squareFromSines,
} satisfies CourseCover;
```

## 7. Practice, demos, notebooks

Each is one file, and its name says where it belongs. The page then shows it by itself.

| To add | Create | Explained in |
|---|---|---|
| Practice questions for Chapter 1 | `Courses/MMP/pc_u1.tex` | [README.md](README.md#writing-questions) |
| The question for class of Chapter 1 | `inClass` in the unit, in `course.ts` | below |
| Your own sheet for that class, with the answer | `Courses/MMP/class/chapter-1.md`. Private, like `notes/` | the sheets of the other courses |
| The first demo of Chapter 1 | `Courses/MMP/demo_u1-1_any-name.ts` | [DEMO_GUIDE.md](DEMO_GUIDE.md) |
| Programs to run on Google Colab (Fortran only, so far) | `Courses/MMP/colab/programs.mjs`, and `notebooks` in `course.ts` | the top of `Fortran/colab/programs.mjs` |

**The question for class** is what makes a student come. They guess at home, and the page tells them that the answer is not
on the site. In class, open the same page, choose "Lecture view", and vote by hand.

```ts
inClass: {
  title: "More waves, a better corner?",
  question: ["Eight sine waves shoot 18% too high beside the jump. You take eighty waves. How high now?"],
  choices: ["Still 18% too high", "About 2% too high", "Not too high at all"],
},
```

- **Never write the answer in `course.ts`,** not even in a comment: that file is public. It belongs in `class/`.
- A good question has a surprising answer that can be *shown* in class, and wrong choices that come from real mistakes.
- Work out the answer yourself, or run it. Make sure that the notes and the practice page do not give it away.

## 8. Publish

Look at the PDF and at the site first, on a phone as well. Solve every question from its text alone. Then:

```bash
npm run check
git status                                   # no file from notes/ may be in the list
git add Courses/MMP
git commit -m "Add Mathematical Physics"
git push                                     # this publishes at once
```

Last, add the course's card to the Lectures & Courses page. It is in the group's own website: `webpage/data/lectures.yaml`.

# Later

**One more chapter**

1. Write `notes/u2.tex`, and add `\include{u2}` to `mmp.tex`.
2. Compile.
3. In `course.ts`, add `2` to `web` and a new entry to `units`.
4. Run `npm run check`.

**A new look for all books**

1. Change `book-style/coursebook.sty`, and nothing else.
2. Compile *every* book, and compare its pages with the old PDF. A small change can move a page break.
3. Run `npm run check`. The web chapters are made afresh.

**A book somewhere else,** such as Overleaf or a colleague's computer: put a copy of `coursebook.sty` beside `mmp.tex`.

# When it goes wrong

| You see | Do this |
|---|---|
| `File 'coursebook.sty' not found` | Make the link of [step 0](#0-once-on-each-computer) |
| `write \usepackage{coursebook} in place of a preamble of its own` | The book has its own preamble. Use the one of [step 2](#2-the-book) |
| `<MINTED>` in red in the PDF, or `some programs show only <MINTED>` | Compile once more, with `-shell-escape` |
| `lists mmp.pdf, which is not in the folder` | Compile the book. `file` in `course.ts` must have the same name |
| `lists chapter 2 as a web page, but it has not been made` | `mmp.tex` does not include that chapter, or another message above says what stopped it |
| `u2.tex:3: \... is not supported in the web notes yet` | The web page does not know this command. Write that line more simply, or teach the command to `scripts/notes.mjs` |
| The PDF is new, but the site shows the old one | Run `npm run check`, and reload the page |
