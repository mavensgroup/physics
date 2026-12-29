# Physics Courses (`course-hub`)

Unified, static multi-course hub for **Dr. Rudra Banerjee (Department of Physics & Nanotechnology, SRMIST)** — hosting lecture notes PDFs with exercises and answers, guided classroom demos, and prediction-gated numerical workbenches on **GitHub Pages** at zero cost.

## Where things are

```text
course-hub/
├── Courses/          Everything you write, one folder per course, and nothing else
├── docs/             How it all works. Start with docs/README.md. NEW_COURSE.md starts a course, DEMO_GUIDE.md builds a demo
├── web/              The chapters as web pages, one folder per course. Made from the notes: never edit them
├── book-style/       The look of every book, for LaTeX
├── AGENTS.md         For AI assistants
├── src/              The site itself. You rarely need to open this
│   ├── courses.ts    Builds each course from its folder, using the file names
│   ├── physics/      Integrators and rotations shared by the demos
│   ├── studio/       The shared pages: course, lab, practice questions, widgets
│   ├── styles/       tokens.css is the only file with colours and font sizes
│   └── theme/        Light and dark appearance
└── scripts/          The checks, their tests, and the reader for .tex questions
```

Content and presentation are strictly separate. A demo supplies physics, parameters and text; one shared template decides
how every demo looks. `npm run check` fails if a file in `Courses/` touches presentation, if the shared code mentions a
particular course or demo, or if a colour or font size appears outside `tokens.css`. If something looks wrong in one demo,
fix the template, never the demo.

**Starting a course, or adding to one?** The design principles for notes, demos, questions and answers, and the checks to make
before publishing, are in [docs/README.md](docs/README.md#design-principles). They apply to every course.

## Commands

```bash
npm run dev      # Start local dev server
npm run check    # Architecture guardrail + TypeScript strict check
npm run build    # Production build into dist/ (ready for GitHub Pages)
```
