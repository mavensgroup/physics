# For AI assistants

Read these before changing anything:

- **[docs/README.md](docs/README.md)**: how the folders work, and the design principles for every course.
- **[docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md)**: how to build a demo or workbench.
- **[docs/NEW_COURSE.md](docs/NEW_COURSE.md)**: how to start a course and its book.

The rules that matter most:

1. Demos contain physics only. All visuals come from the shared template in `src/studio/`.
2. Never edit the teaching text in `Courses/*/notes/*.tex` unless asked. That folder is private and ignored by git: never
   add it by force, and never run `git clean -x`. The same holds for `Courses/*/class/`, the teacher's sheets for class.
3. Never edit `web/`. `npm run check` makes it from the notes.
4. Never change an `id`. Web addresses and students' saved work depend on it.
5. `npm run check` does not check physics. Compare with exact results yourself, and say honestly what you did not check.
6. The look of every book is in `book-style/coursebook.sty`. Never copy a preamble or change the look in one book. Start
   a course with `npm run new-course`.
7. The answers to the class questions (`inClass` in `course.ts`) stand only in `Courses/*/class/`, which is private. Never write
   them anywhere else, not even in a comment or a commit message.
8. `Courses/` holds courses and nothing else: one folder for each. Guides go to `docs/`, web chapters to `web/`, the look of the books to `book-style/`,
   programs to `scripts/`.
9. Pushing to `main` publishes the site at once.
