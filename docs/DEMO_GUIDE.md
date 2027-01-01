# How to build a demo or workbench

For anyone taking this site forward, human or AI. It describes what exists, so that a new demo needs **physics only**.
The rules on questions, answers and correctness are in [README.md](README.md#design-principles); read them too.

1. [The one idea to understand first](#1-the-one-idea-to-understand-first)
2. [Demo or workbench?](#2-demo-or-workbench)
3. [What happens to your file](#3-what-happens-to-your-file)
4. [The parts of a lab](#4-the-parts-of-a-lab)
5. [The figures you can use](#5-the-figures-you-can-use)
6. [A complete example](#6-a-complete-example)
7. [How to work, step by step](#7-how-to-work-step-by-step)
8. [Testing the physics](#8-testing-the-physics)
9. [Mistakes already made here](#9-mistakes-already-made-here)
10. [When the template cannot do it](#10-when-the-template-cannot-do-it)
11. [Before you say it is finished](#11-before-you-say-it-is-finished)

## 1. The one idea to understand first

**Every visual comes from one shared template.** A demo is a single file, `Courses/<course>/demo_uN-M_name.ts`, that says
*what is true*: numbers, formulas, positions, and what each thing means. The template in `src/studio/` decides *how it
looks*: page, buttons, sliders, colours, fonts, axes, arrows, labels, dark mode, phone layout, keyboard use.

| You write | The template does |
|---|---|
| "a vector from here to there; it is a force" | arrow shape, colour, label position, light and dark |
| "a slider for ω from 0 to 5" | the slider, its number, touch and keyboard |
| the equations of motion and the time step | running, pausing, stepping, equal speed on every screen |
| choices, the right answer, the explanation | the prediction page, saved answers, the log |

So a demo **never** contains HTML, CSS, React, canvas calls, a colour, a font, a pixel size or a new page.
`npm run check` rejects them. If a figure looks wrong, the template is wrong: fix it there, for every demo at once.

Labs are TypeScript with no libraries. They may import only from `../../src/studio/types`, `../../src/physics/` and other
files in `Courses/`.

## 2. Demo or workbench?

| | Demo: `kind: "demo"` | Workbench: `kind: "exercise"` |
|---|---|---|
| For | The teacher, in class | The student, alone |
| Built on | `steps`: three to five guided steps | `presets`, `lenses`, sliders |
| Ends in | One concept check | Predictions to commit to, then test |
| Tabs | Explore, Concept check, Theory | Predict, Workbench, Theory, Log |
| On arrival | The first step, paused, so that the class can say what will happen | Predict, until every prediction is committed. After that, the Workbench |
| Extra | Arrow keys and presenter remotes change the step | "Record" writes the meters to the student's log |

One lab, one idea. If the title needs "and", it may be two labs.

**Predict first.** Students who only watch a demonstration understand it no better than those who never see it; those who predict first do (Crouch, Fagen, Callan and Mazur, *Am. J. Phys.* 72, 835, 2004, [doi:10.1119/1.1707018](https://doi.org/10.1119/1.1707018)). So the template shows one question at a time. After committing, the student is sent to the simulation, and the explanation opens when they come back, or if they ask for it. A workbench opened before its predictions are committed stands still, with a link to the prediction and a "Skip" button. Nobody is ever locked out, and lecture view ignores all of this.

## 3. What happens to your file

- **The name places it.** `demo_u4-2_heavy-top.ts` is the second lab of unit 4. The words after the number are free.
- **Nothing else needs registering.** The site finds the file, lists it under its unit and gives it a page.
- To list it under another unit too, add its number to that unit in `course.ts`: `alsoShow: ["u4-2"]`.

Every frame, the template calls `step`, then `views`; a few times a second it also calls `meters`:

```text
init(params) ─► state ─► step(state, params, dt) ─► state ─► ...
                  │
                  ├─► views(state, params, lens)  ─► the figures
                  └─► meters(state, params)       ─► the readings under them
```

There are 60 frames a second on every screen, so the simulation covers **60 × `dt` × `stepsPerFrame`** units of time per
second. Choose `dt` for accuracy and `stepsPerFrame` for speed.

## 4. The parts of a lab

The exact types are in [`src/studio/types.ts`](../src/studio/types.ts): `MechanicsLab` and what it uses.

| Field | What to write |
|---|---|
| `id` | Lower case with hyphens, unique in the course. It is the web address and the key of students' saved work: **never change it later**. Write it as `  id: "..."` on a line of its own, indented by two spaces |
| `kind` | `"demo"` or `"exercise"` |
| `unit` | Small line above the title, with the section of the notes: `"Chapter 4.6 · The Heavy Top"` |
| `title`, `subtitle` | The idea, then one sentence on what the student will see |
| `tags` | A few keywords. Not shown at present |
| `sketch` | A line drawing for the card: one to three curves with role `primary`, `secondary` or `accent`. It is scaled to fit |
| `defaultParams` | A value for every control |
| `controls` | `slider` (`min`, `max`, `step`, `digits`, `unit`) or `segmented` (options). `resetsSimulation: true` if the change needs a fresh start |
| `steps` | For demos: `title`, `prose`, optional `equationLatex`, `patch` (the parameters it sets), `pauseOnEnter`, `lens`. Entering a step restarts the simulation |
| `presets` | For workbenches: named sets of parameters |
| `lenses` | Two or three ways to look at the same motion. The chosen `id` reaches `views` as its third argument |
| `dt`, `stepsPerFrame` | See above |
| `movesPerSecond` | Only for labs that go from move to move, such as one line of a program after another. Each `step` is then one move, and the step button makes one |
| `init`, `step`, `views`, `meters` | See section 3. All four are pure: same input, same output. `step` returns a **new** state and never changes the old one |
| `data` | Optional. The numbers behind the "Data" button, which saves the run as a text file that Fortran, Python and a spreadsheet can read: `columns` (plain text with units), `row` (one row for each frame; nothing once the run is over), and `note` (constants that no control shows). With these a student must be able to repeat the run in a program of their own |
| `challenges` | `question`, `choices`, `correctId`, `explanation`, and `setupPatch`: the parameters loaded by "Test it in the simulation". An optional formula, `mathLatex`, waits behind "Show a hint" and stands under the explanation later, so the question must be complete without it. Choices of one question have similar length and detail, wrong ones come from real misconceptions, and the reason goes into the explanation. `npm run check` warns when the right choice is more than 25% longer than every other. Vary the place of the right one too |
| `notes` | The Theory tab: headings, paragraphs, an optional equation each |

**Text.** Titles, labels, prose, captions and choices are plain text with Unicode: `ω₀`, `θ̇`, `½mv²`, `−`. An underscore
makes a subscript: `V_eff`. LaTeX works only in `equationLatex` and `mathLatex`, with the backslash doubled:
`"\\dot{\\theta}"`. The macros in `src/studio/mathMacros.json` are available there.

## 5. The figures you can use

`views` returns one to three figures; two side by side is the usual choice. Each has `kind`, `id`, `title` and `caption`.

| `kind` | Use it for | Give it |
|---|---|---|
| `scene2d` | Things in space, and phase portraits. One unit is equally long along both axes | `domain`, `axisLabels`, `items`: `curve`, `polygon`, `vector`, `body`, `rightAngle` |
| `plot2d` | Graphs. The axes scale separately | `domain`, `axisLabels`, `series`, and optional `horizontalRules` and `markers` |
| `scene3d` | Rigid bodies and rotations. The student can turn it | `extent` (half the size of the scene), `items`: `curve3d`, `vector3d`, `body3d` |
| `bars` | Comparing a few numbers, with a zero line | `range`, `unit`, `bars` |
| `matrix` | A matrix, with an optional gauge under it | `rows`, `symbolLatex`, `gauge` |
| `code` | A program, with the lines marked that are running or waiting | `lines`, `marks` (lines counted from 0, each with a `tone`) |
| `boxes` | Variables in memory: named boxes with values, in groups that can sit inside one another | `groups` with `label`, `depth`, `tone`, `boxes`; optional `status`, `note` |

**A tone says what a thing is, never what colour it has.** Keep these meanings in every lab:

| Tone | Meaning |
|---|---|
| `primary` | The motion being studied; a virtual displacement |
| `secondary` | A second body or curve; the moving partner |
| `potential` | Potential energy, conserved quantities, normal forces |
| `force` | Applied forces, separatrices, real displacements, warnings |
| `reference` | Auxiliary frames, phase space, the line of nodes |
| `neutral` | Bodies, rods, tracks, supports |
| `muted` | Ghosts, history, reference lines |

**The first figure is the main one.** On a phone it comes first and stays in view, at about a third of the height of the screen, while the student moves the controls under it. So put there what the sliders change, and check that it can be read when it is that small. The second figure and the readings come after the controls.

Good to know:
- Items are drawn in order, so put the background first. `scene3d` hides nothing behind anything else: draw far things
  first, and keep solid bodies as outlines.
- Everything is clipped to the axes. Choose a `domain` that holds every step, preset and slider position.
- An arrow shorter than 2 pixels is not drawn, and neither is its label. Scale forces for display, and state the scale if
  it matters.
- **Never put a changing number in a `title`, `caption` or series `label`.** The page would be redrawn on every frame.
  Changing numbers belong in `meters`.
- Trails: keep the last few hundred to two thousand points, and make sure that they fill the visible time range.
- `views` runs 60 times a second. Keep it under about 5 ms.

**Ready-made physics** in `src/physics/`: Verlet, RK4 and Euler steps for one and two dimensions and the area of a polygon
(`integrators.ts`); rotation matrices, products and vectors (`linalg3d.ts`). A new general method goes there, not into a
demo.

## 6. A complete example

A small workbench that runs as it stands. Copy it, or the existing lab that is closest to yours.

```ts file=example
import { stepPhase1D } from "../../src/physics/integrators";
import { defineLab, type SketchLayer } from "../../src/studio/types";

type Params = { mass: number; stiffness: number; x0: number };

interface State {
  t: number;
  x: number;
  p: number;
  trace: ReadonlyArray<readonly [number, number]>;
}

const energy = (s: State, q: Params) => (s.p * s.p) / (2 * q.mass) + 0.5 * q.stiffness * s.x * s.x;

const sketch = (): ReadonlyArray<SketchLayer> => [
  { role: "primary", points: Array.from({ length: 80 }, (_, i) => [i / 12, Math.cos(i / 6)] as const) },
];

export default defineLab<Params, State>({
  id: "example-oscillator",
  kind: "exercise",
  unit: "Chapter 1 · Example",
  title: "What Sets the Period of a Spring?",
  subtitle: "Change the mass, the spring and the starting distance, and see which of them the period depends on.",
  tags: ["Example"],
  sketch,
  defaultParams: { mass: 1, stiffness: 1, x0: 1 },
  controls: [
    { kind: "slider", key: "mass", label: "Mass m", unit: "kg", min: 0.5, max: 4, step: 0.5, digits: 1, resetsSimulation: true },
    { kind: "slider", key: "stiffness", label: "Spring constant k", unit: "N/m", min: 0.5, max: 4, step: 0.5, digits: 1, resetsSimulation: true },
    { kind: "slider", key: "x0", label: "Starting distance x_0", unit: "m", min: 0.2, max: 1.4, step: 0.2, digits: 1, resetsSimulation: true },
  ],
  presets: [
    { label: "Light mass, stiff spring", patch: { mass: 0.5, stiffness: 4 } },
    { label: "Heavy mass, soft spring", patch: { mass: 4, stiffness: 0.5 } },
  ],

  dt: 0.01, // a small fraction of the shortest period, 2.2 s
  stepsPerFrame: 2, // 60 × 0.01 × 2 = 1.2 seconds of motion per second

  init: (q) => ({ t: 0, x: q.x0, p: 0, trace: [[0, q.x0]] }),

  step(s, q, dt) {
    const [x, p] = stepPhase1D(s.x, s.p, dt, q.mass, (at) => -q.stiffness * at, "verlet");
    const t = s.t + dt;
    return { t, x, p, trace: [...s.trace.slice(-1199), [t, x]] };
  },

  views(s, q) {
    const end = Math.max(12, s.t);
    return [
      {
        kind: "scene2d",
        id: "spring",
        title: "Mass on a Spring",
        caption: "The arrow is the force −kx, drawn at 0.25 m per newton",
        domain: { x: [-1.6, 1.6], y: [-1, 1] },
        axisLabels: { x: "x (m)", y: "" },
        items: [
          { type: "curve", points: [[-1.6, -0.12], [1.6, -0.12]], tone: "muted" },
          { type: "vector", from: [s.x, 0], to: [s.x - 0.25 * q.stiffness * s.x, 0], tone: "force", label: "F" },
          { type: "body", at: [s.x, 0], tone: "neutral", size: "lg", label: "m" },
        ],
      },
      {
        kind: "plot2d",
        id: "motion",
        title: "Displacement Against Time",
        caption: "The period is the time between two neighbouring peaks",
        domain: { x: [end - 12, end], y: [-1.6, 1.6] },
        axisLabels: { x: "t (s)", y: "x (m)" },
        series: [{ label: "x(t)", points: s.trace, tone: "primary" }],
      },
    ];
  },

  meters(s, q) {
    const e0 = 0.5 * q.stiffness * q.x0 * q.x0;
    const drift = Math.abs(energy(s, q) / e0 - 1);
    return [
      { id: "time", label: "Time", value: s.t.toFixed(1), unit: "s" },
      { id: "energy", label: "Energy", value: energy(s, q).toFixed(3), unit: "J" },
      { id: "drift", label: "Energy error", value: (100 * drift).toFixed(4), unit: "%", tone: drift < 1e-3 ? "ok" : "warn" },
    ];
  },

  challenges: [
    {
      id: "double-the-distance",
      kicker: "Prediction · Amplitude",
      question: "The mass is released from twice the distance. What happens to the period?",
      setupPatch: { mass: 1, stiffness: 1, x0: 1.4 },
      choices: [
        { id: "longer", text: "It doubles, because the mass has twice as far to go." },
        { id: "same", text: "It stays the same." },
        { id: "shorter", text: "It halves, because the force is twice as large." },
      ],
      correctId: "same",
      explanation:
        "The path is twice as long, but the force, and so the speed at every stage, is twice as large too. The two effects cancel exactly, because the force is proportional to x.",
    },
  ],

  notes: [
    {
      heading: "Why the Starting Distance Drops Out",
      paragraphs: ["The equation of motion is linear: if x(t) is a solution, so is 2x(t), with the same period."],
      equationLatex: "m\\ddot{x} = -kx \\quad\\Longrightarrow\\quad T = 2\\pi\\sqrt{\\frac{m}{k}}",
    },
  ],
});
```

Among the existing labs, start from:

| You need | Look at |
|---|---|
| Guided steps, two frames side by side | `demo_u1-1` |
| Vectors, right angles, bars | `demo_u2-1` |
| Work and energy against time | `demo_u2-2` |
| Orbits, V_eff, three lenses, a choice of integrator | `demo_u2-3` |
| Phase space, many points at once, a run that ends | `demo_u3-1` |
| Three dimensions, rotations, a matrix with a gauge | `demo_u4-1` |
| A program followed line by line, with its variables | `demo_u6-1` of the Fortran course |

## 7. How to work, step by step

1. **Read** the section of the notes (`Courses/<course>/notes/`, or the PDF), the unit's practice questions and the other
   labs. If there is a `DEMO_PLAN.md` in `notes/`, start from its entry. Don't answer a question that a practice question
   asks.
2. **Write one sentence:** what will the student believe afterwards that they did not believe before?
3. **Write down the physics:** the equations, the conserved quantities, and one exact result to test against.
4. **Choose the units** so that the motion takes a few seconds. If you change nature for that (weak gravity, small orbits),
   say so in the caption.
5. **Write `init`, `step` and `meters`,** and test them without any figure (section 8).
6. **Then `views`.** One figure for what happens, one for why.
7. **Then the words:** steps, challenges, theory. Use the notes' symbols and conventions. Wrong choices come from real
   mistakes, and the explanation says why the tempting one fails.
8. **Look at it** with `npm run dev`, on a phone and a computer, light and dark, at both ends of every slider.
9. **Test again** (section 8), then `npm run check` and `npm run build`.

**Language:** plain British English, short sentences, for students who may not be fluent. Say what happens. Avoid "amazing"
and strings of exclamation marks.

## 8. Testing the physics

`npm run check` finds forbidden code, wrong names and type errors. **It knows nothing about physics.** Test that yourself,
in this order:

1. **Conserved quantities** stay constant for as long as the lab can run.
2. **An exact result:** a period, an angle, a threshold, a limit.
3. **Half the time step** gives the same answer.
4. **Every slider at both ends,** alone and together: no infinities, nothing out of view.
5. **A second method** for anything surprising.
6. **Every sentence** in the steps, captions, choices and explanations, read as a claim.

This script does the mechanical part for one lab. Save it outside the project, or don't commit it:

```js file=trycheck
// node try-lab.mjs Courses/CMech/demo_u2-3_kepler-orbits.ts     (run in the course-hub folder)
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";

const out = join(tmpdir(), `lab-${process.pid}.mjs`);
await build({ entryPoints: [process.argv[2]], bundle: true, format: "esm", outfile: out, logLevel: "error" });
const lab = (await import(pathToFileURL(out).href)).default;
const problems = new Set();
const lenses = lab.lenses?.map((l) => l.id) ?? ["default"];

function numbers(value, where) {
  if (typeof value === "number" && !Number.isFinite(value)) problems.add(`${where}: not a finite number`);
  else if (value && typeof value === "object") for (const v of Object.values(value)) numbers(v, where);
}

/** Runs the lab for two minutes on screen, and looks at every tenth frame. Some errors take that long to grow. */
function run(patch, name, seconds = 120) {
  const params = { ...lab.defaultParams, ...patch };
  let state = lab.init(params);
  let slowest = 0;
  for (let frame = 0; frame < 60 * seconds; frame++) {
    for (let i = 0; i < lab.stepsPerFrame; i++) state = lab.step(state, params, lab.dt);
    if (frame % 10) continue;
    for (const lens of lenses) {
      const start = performance.now();
      const views = lab.views(state, params, lens);
      if (frame > 60) slowest = Math.max(slowest, performance.now() - start);
      numbers(views, `${name}, figures`);
      for (const v of views) {
        if (v.kind !== "scene2d") continue;
        for (const item of v.items) {
          if (item.type !== "body") continue;
          const [x, y] = item.at;
          if (x < v.domain.x[0] || x > v.domain.x[1] || y < v.domain.y[0] || y > v.domain.y[1]) problems.add(`${name}: ${item.label ?? "a body"} leaves "${v.title}"`);
        }
      }
    }
    for (const m of lab.meters(state, params)) if (/NaN|Infinity/.test(m.value)) problems.add(`${name}: meter "${m.label}" shows ${m.value}`);
  }
  const readings = lab.meters(state, params).map((m) => `${m.label} ${m.value}${m.unit ?? ""}`).join(" | ");
  console.log(`${name}: ${readings} (slowest frame ${slowest.toFixed(1)} ms)`);
}

const fits = (patch, name) => {
  for (const [key, value] of Object.entries(patch)) {
    const c = lab.controls.find((k) => k.key === key);
    if (!c) problems.add(`${name}: no control sets "${key}"`);
    else if (c.kind === "segmented") c.options.some((o) => o.value === value) || problems.add(`${name}: ${key} has no option "${value}"`);
    else {
      const marks = (value - c.min) / c.step;
      if (value < c.min || value > c.max || Math.abs(marks - Math.round(marks)) > 1e-6) problems.add(`${name}: ${key} = ${value} is not on its slider`);
    }
  }
};

run({}, "default");
for (const s of [...(lab.steps ?? []), ...(lab.presets ?? [])]) {
  fits(s.patch, s.title ?? s.label);
  run(s.patch, s.title ?? s.label);
}
for (const c of lab.controls) {
  for (const v of c.kind === "slider" ? [c.min, c.max] : c.options.map((o) => o.value)) run({ [c.key]: v }, `${c.label} = ${v}`, 5);
}
for (const c of lab.challenges) {
  fits(c.setupPatch, c.id);
  if (!c.choices.some((x) => x.id === c.correctId)) problems.add(`${c.id}: the correct answer is not among the choices`);
}
console.log(problems.size ? `\nLook at these:\n${[...problems].map((p) => `  - ${p}`).join("\n")}` : "\nNo mechanical problems. Now check the physics.");
```

It does **not** compare anything with theory. Write those few lines yourself for each lab: import it in the same way, run
it, and compare the state with the exact result.

## 9. Mistakes already made here

Each of these was once live on this site, and looked convincing.

| What went wrong | The lesson |
|---|---|
| A lab about area conservation showed the area growing 24 times. The method was fine; the outline had only 64 points | Check what is *drawn and measured*, not only the integrator |
| "Eccentricity 0.5" gave an orbit running far out of view as soon as another slider moved | A slider's label must stay true for every setting of the others |
| A normal force was a made-up number that looked right | Every arrow is calculated |
| Meters printed "0.0000" as text | Calculate it, and let it come out zero |
| An explanation said Euler's method expands phase space; for that orbit it shrinks | Check the reason, not only the result |
| dr was drawn to first order and missed the wire it had to land on | A finite picture needs the finite formula |
| "Gimbal lock" was announced 5° too early | Report a condition only where it holds |
| A spinning top ran perfectly for 10 seconds, then fell apart: a rounding error in the length of its axis grew exponentially | Test for minutes, as long as a class may leave it running. Put a constraint back in place after every step |
| Planets on shrunken orbits with real names and AU on the axes | Say what is not to scale |

## 10. When the template cannot do it

First look for another way with the seven kinds of figure. If something is really missing:

1. **Describe the need in general terms:** "a shaded surface in 3D", not "the ellipsoid for the racket lab".
2. **Add it to the shared code:** its type in `src/studio/types.ts`; drawing in `src/studio/renderDescriptor.ts` (canvas) or
   `src/studio/lab/DataFigure.tsx` (HTML). It takes a `tone`, never a colour. New colours or sizes go in
   `src/styles/tokens.css`, for light **and** dark.
3. **Never mention a lab or course in shared code.** The check rejects that.
4. **Look at every existing lab again** afterwards, on a phone and in the dark.

What the check rejects in a demo, even inside ordinary text: `className`, colours such as `#ff0000`, `ctx.`, and the
words `window` and `document`. Write "the time interval", not "the time window".

## 11. Before you say it is finished

- [ ] The one idea is clear without a teacher
- [ ] It agrees with an exact result, and you can say which one and how closely
- [ ] Conserved quantities hold for the whole run; half the time step changes nothing
- [ ] Both ends of every slider, every step and every preset: finite, in view, and true to their labels
- [ ] Every sentence and quiz answer has been checked as a claim
- [ ] Symbols and conventions match the notes; no practice question is given away
- [ ] Anything not to scale is stated in the caption
- [ ] Looked at on a phone and a computer, in light and dark, and in lecture view
- [ ] `npm run check` and `npm run build` pass
- [ ] No file outside `Courses/<course>/` changed, unless the template itself needed something general
- [ ] Publishing means pushing to `main`, and it goes live at once. Ask the course owner first
