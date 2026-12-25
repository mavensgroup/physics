# Your courses

Everything you write is here, one folder per course. The file names tell the site where things go.

```text
Courses/
└── CMech/
    ├── course.ts                 Titles, summaries and the list of units
    ├── cmech.pdf                 The lecture notes
    ├── demo_u1-1_....ts          Unit 1, first demo or workbench
    ├── demo_u2-1_....ts          Unit 2, first
    ├── demo_u2-2_....ts          Unit 2, second
    ├── pc_u1.tex                 Unit 1, practice questions
    ├── pc_u2.tex                 Unit 2, practice questions
    └── cover.ts                  The picture on the home page card
```

The words after the number (`_kepler-orbits`) are only for you.

| To do this | Do this |
|---|---|
| Edit a question | Open `pc_u2.tex` |
| Add questions to a unit | Create `pc_u3.tex` |
| Add a demo | Create `demo_u2-4_any-name.ts`, starting from a copy of another one. Give it a new `id` |
| Change a title or summary | Open `course.ts` |
| Update the notes | Replace `cmech.pdf` |
| Start a course | Copy the folder, rename it, and change `course.ts`, including its `id` |

Then, in the `course-hub` folder:

```bash
npm run dev      # see it on your computer
npm run check    # tells you in plain words if a file is misnamed or a formula is broken
git add -A && git commit -m "What changed" && git push     # publish
```

**This folder is public** once you push: anyone can see every file in it.

**Never change an `id`** after students have started. It is part of the web address and of their saved work.

## Where each question lives

- **Lecture notes:** practice tied to a section, such as derivations, calculations and numerical work.
- **Here:** "audit this AI solution", conceptual questions, modelling labs and exam practice.
- **No question in both.** Where the notes lose one, a line there points to it by its title.

## Writing questions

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

`\vb`, `\vu`, `\dd`, `\dv`, `\pdv`, `\grad`, `\lag`, `\ham`, `\act` and `\pbr` work as in the notes, without starred or
optional forms. `\units{m}` sets a unit inside a formula. Anything the page can't show, such as `\ref`, is reported with
its file and line. New macros go in `src/studio/mathMacros.json`.
