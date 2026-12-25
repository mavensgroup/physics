# Physics Courses (`course-hub`)

Unified, static multi-course hub for **Dr. Rudra Banerjee (Department of Physics & Nanotechnology, SRMIST)** — hosting lecture notes PDFs with exercises and answers, guided classroom demos, and prediction-gated numerical workbenches on **GitHub Pages** at zero cost.

## Directory Architecture

Content and presentation are strictly separate. A lab supplies physics, parameters and text; one
shared template decides how every lab looks. No lab or course has its own view.

```text
course-hub/
├── public/courses/<course-id>/   # Compiled lecture notes, exercises included
├── src/
│   ├── courses/                  # CONTENT  Course manifests (units, PDFs, lazy loader)
│   ├── labs/<course-id>/         # CONTENT  Demos & workbenches as pure data and physics
│   ├── questions/<course-id>/    # CONTENT  Practice questions for each unit, in LaTeX
│   ├── physics/                  # CONTENT  Shared integrators & SO(3) algebra
│   ├── studio/                   # VIEW     Site frame, pages, figure renderer, lab contract (types.ts)
│   │   ├── questions/            # VIEW     The one page all practice questions are shown in
│   │   ├── lab/                  # VIEW     The one lab template: figures, guide, controls, predict, theory, log
│   │   └── ui/                   # VIEW     Widgets: buttons, toggle groups, sliders, icons
│   ├── styles/                   # VIEW     tokens.css is the only file with colours and font sizes
│   ├── theme/                    # VIEW     Light and dark appearance
│   └── routing.ts                # Addresses: #/course/<course>/<lab>?tab=<tab>
└── scripts/                      # Architecture rules, their tests, and the checker
```

`npm run check:arch` fails the build if content touches presentation, if the studio mentions a
specific lab or course, or if a colour or font size appears outside `tokens.css`.

If something looks wrong in one lab, fix the shared template, never the lab.

## Practice Questions

**Where each question lives**

- **Lecture notes:** practice tied to a section, such as derivations, calculations and numerical work.
- **Here, one page per unit:** "audit this AI solution", conceptual questions, modelling labs and exam practice.
- **No question in both.** Where the notes lose one, a line there points to it by its title.

Each unit has one file, `src/questions/<course-id>/<unit>.tex`:

```latex
\begin{questions}{Test yourself}
\begin{question}[audit]{A short title}      % conceptual, audit, lab or exam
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

`\vb`, `\vu`, `\dd`, `\dv`, `\pdv`, `\grad`, `\lag`, `\ham`, `\act` and `\pbr` work as in the notes (without starred or
optional forms); `\units{m}` sets a unit inside a formula. Anything the page can't show, such as `\ref`, stops the build
and names the file and line. Add new macros to `src/studio/mathMacros.json`.

## Adding Your Next Course (e.g. Mathematical Methods or Computational Physics)

1. Drop compiled PDFs into `public/courses/<course-id>/`.
2. Add pure-TS demos/workbenches in `src/labs/<course-id>/` and export an array from `index.ts`.
3. Create `src/courses/<course-id>.ts` (units, PDFs, `loadLabs: () => import(...)`) and add it to `src/courses/registry.ts`.
   To link a unit to its chapter in the PDF, give it `reading: { resourceId: "notes", destination: "chapter.2" }` (the bookmark name LaTeX `hyperref` creates).
   Give it a `cover` (a few curves, as plain points) and its card on the home page gets a picture.
4. Run `npm run build` — courses are automatically code-split per subject and verified by `verify-architecture.mjs`.

## Commands

```bash
npm run dev      # Start local dev server
npm run check    # Architecture guardrail + TypeScript strict check
npm run build    # Production build into dist/ (ready for GitHub Pages)
```
