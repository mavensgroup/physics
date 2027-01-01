import { stepPhase1D } from "../../src/physics/integrators";
import { defineLab, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type Params = { start: number; order: string; dt: string };

/** Angle in radians and speed in radians per second. */
interface Bob {
  angle: number;
  speed: number;
}

interface State {
  t: number;
  bob: Bob;
  /** The true motion, from a far more accurate method. */
  exact: Bob;
  farthest: number;
  /** Time and energy, for the graph. */
  history: ReadonlyArray<readonly [number, number]>;
  highest: number;
}

const G = 9.81;
const LENGTH = 1;
const DEGREE = Math.PI / 180;
const pull = (angle: number) => -(G / LENGTH) * Math.sin(angle);

/** In units of m g l: 1 is just enough to stand on the top. */
const energy = (b: Bob) => (0.5 * LENGTH * b.speed * b.speed) / G - Math.cos(b.angle);

/** One step of the program in the notes, with its two lines in either order. */
function advance({ angle, speed }: Bob, dt: number, order: string): Bob {
  const change = pull(angle) * dt;
  return order === "old"
    ? { angle: angle + speed * dt, speed: speed + change }
    : { angle: angle + (speed + change) * dt, speed: speed + change };
}

const at = (angle: number, r = LENGTH): readonly [number, number] => [r * Math.sin(angle), -r * Math.cos(angle)];
const circle = Array.from({ length: 73 }, (_, i) => at((i * Math.PI) / 36));

const sketch = (): ReadonlyArray<SketchLayer> => [
  { role: "accent", points: circle },
  { role: "secondary", points: [[0, 0], at(120 * DEGREE)] },
  { role: "primary", points: Array.from({ length: 40 }, (_, i) => at((120 - 6 * i) * DEGREE)) },
];

export default defineLab<Params, State>({
  id: "pendulum-over-the-top",
  kind: "demo",
  unit: "Chapter 1.5 · The Pendulum That Went Over the Top",
  title: "The Pendulum That Went Over the Top",
  subtitle: "Let a pendulum go from rest. Nobody pushes it, and still it climbs over the top, until you exchange two lines of the program.",
  tags: ["Euler's method", "Energy", "Verification"],
  sketch,

  defaultParams: { start: 120, order: "old", dt: "0.01" },
  controls: [
    {
      kind: "segmented",
      key: "order",
      label: "Which line comes first?",
      options: [
        { value: "old", label: "angle, then speed" },
        { value: "new", label: "speed, then angle" },
      ],
      resetsSimulation: true,
    },
    { kind: "slider", key: "start", label: "Let go at", unit: "°", min: 10, max: 150, step: 5, digits: 0, resetsSimulation: true },
    {
      kind: "segmented",
      key: "dt",
      label: "Time step",
      options: [
        { value: "0.02", label: "0.02 s" },
        { value: "0.01", label: "0.01 s" },
        { value: "0.005", label: "0.005 s" },
      ],
      resetsSimulation: true,
    },
  ],

  steps: [
    {
      id: "over",
      title: "Nobody Pushed It",
      prose:
        "The pendulum is let go at 120° and swings. The pale one shows the true motion. At first the two agree. Then ours swings a little too far, and further each time. After about ten seconds it goes over the top.",
      equationLatex: "\\ddot\\theta = -\\frac{g}{l}\\sin\\theta",
      patch: { start: 120, order: "old", dt: "0.01" },
    },
    {
      id: "energy",
      title: "The Energy Tells You",
      prose:
        "Start again, and look only at the graph. Nothing rubs and nobody pushes, so the energy must stay at 0.5. It grows from the very first swing, long before the motion looks wrong. When it reaches 1, the pendulum has enough to stand on the top.",
      equationLatex: "E = \\frac{l\\,\\omega^2}{2g} - \\cos\\theta",
      patch: { start: 120, order: "old", dt: "0.01" },
    },
    {
      id: "shorter",
      title: "Is a Shorter Step the Cure?",
      prose:
        "The step is now half as long. The energy grows about half as fast, but it still grows. The pendulum will go over the top too, only later. A shorter step buys time. It does not repair the method.",
      patch: { start: 120, order: "old", dt: "0.005" },
    },
    {
      id: "exchange",
      title: "Exchange Two Lines",
      prose:
        "Now the program finds the new speed first, and moves the angle with that. Nothing else has changed. The energy trembles a little in every swing, but it does not run away. The pendulum keeps swinging between the same two points.",
      patch: { start: 120, order: "new", dt: "0.01" },
    },
  ],

  dt: 0.02,
  stepsPerFrame: 1, // 1.2 seconds of motion in a second

  init(p) {
    const bob = { angle: p.start * DEGREE, speed: 0 };
    return { t: 0, bob, exact: bob, farthest: bob.angle, history: [[0, energy(bob)]], highest: energy(bob) };
  },

  step(s, p, dt) {
    const h = Number(p.dt);
    let bob = s.bob;
    let farthest = s.farthest;
    for (let i = 0; i < Math.round(dt / h); i++) {
      bob = advance(bob, h, p.order);
      farthest = Math.max(farthest, Math.abs(bob.angle));
    }
    let [angle, speed] = [s.exact.angle, s.exact.speed];
    for (let i = 0; i < 4; i++) [angle, speed] = stepPhase1D(angle, speed, dt / 4, 1, pull, "rk4");
    const t = s.t + dt;
    const e = energy(bob);
    return { t, bob, exact: { angle, speed }, farthest, history: [...s.history.slice(-1499), [t, e]], highest: Math.max(s.highest, e) };
  },

  data: {
    note: `g = ${G} m/s^2, l = ${LENGTH} m, let go from rest`,
    columns: ["t (s)", "angle (rad)", "speed (rad/s)", "energy (in units of m g l)", "true angle (rad)"],
    row: (s) => [s.t, s.bob.angle, s.bob.speed, energy(s.bob), s.exact.angle],
  },

  views(s, p): ReadonlyArray<ViewDescriptor> {
    const e0 = -Math.cos(p.start * DEGREE);
    const end = Math.max(20, s.t);
    const over = s.farthest > Math.PI;
    const old = p.order === "old";
    const first = "angle = angle + speed * dt";
    const second = "speed = speed + pull * dt";
    return [
      {
        kind: "scene2d",
        id: "pendulum",
        title: "The Pendulum",
        caption: "Blue: the program. It turns red once it has gone over the top. Grey and dashed: the true motion",
        domain: { x: [-1.25, 1.25], y: [-1.25, 1.25] },
        axisLabels: { x: "x (m)", y: "y (m)" },
        items: [
          { type: "curve", points: circle, tone: "muted", emphasis: "faint" },
          { type: "curve", points: [[0, 0], at(s.exact.angle)], tone: "muted", style: "dashed" },
          { type: "body", at: at(s.exact.angle), tone: "muted", size: "md" },
          { type: "curve", points: [[0, 0], at(s.bob.angle)], tone: "neutral", emphasis: "strong" },
          { type: "body", at: [0, 0], tone: "neutral", size: "sm" },
          { type: "body", at: at(s.bob.angle), tone: over ? "force" : "primary", size: "lg" },
        ],
      },
      {
        kind: "plot2d",
        id: "energy",
        title: "The Energy, in Units of mgl",
        caption: "It should stay on the green line. Above the red one, the pendulum can go over the top",
        domain: { x: [end - 20, end], y: [Math.min(-1.1, e0 - 0.1), Math.max(1.6, s.highest + 0.2)] },
        axisLabels: { x: "time (s)", y: "E" },
        series: [{ label: "Program", points: s.history, tone: "primary" }],
        horizontalRules: [
          { y: e0, tone: "potential", style: "dashed", label: "Should be" },
          { y: 1, tone: "force", style: "dashed", label: "Top" },
        ],
      },
      {
        kind: "code",
        id: "loop",
        title: "The Loop",
        caption: "The two marked lines are the only difference between the two programs",
        lines: ["do step = 1, n", "  pull = -(g / length) * sin(angle)", `  ${old ? first : second}`, `  ${old ? second : first}`, "end do"],
        marks: [{ line: 2, tone: "primary" }, { line: 3, tone: "primary" }],
      },
    ];
  },

  meters(s, p) {
    const e = energy(s.bob);
    const off = Math.abs(e + Math.cos(p.start * DEGREE));
    const over = s.farthest > Math.PI;
    return [
      { id: "time", label: "Time", value: s.t.toFixed(1), unit: "s" },
      { id: "far", label: "Farthest angle so far", value: (s.farthest / DEGREE).toFixed(1), unit: "°", tone: over ? "err" : "neutral" },
      { id: "energy", label: "Energy now", value: e.toFixed(3), unit: "mgl", tone: off > 0.1 ? "err" : "neutral" },
      { id: "top", label: "Over the top?", value: over ? "yes" : "no", tone: over ? "err" : "ok" },
    ];
  },

  challenges: [
    {
      id: "small-swing",
      kicker: "Concept check · Small swings",
      question: "The same program, with the angle line first, now starts at only 20°. Will this pendulum behave?",
      setupPatch: { start: 20, order: "old", dt: "0.02" },
      choices: [
        { id: "fine", text: "Yes. For small angles the method is accurate enough." },
        { id: "same", text: "No. Its energy grows as well, and so does the swing." },
        { id: "stops", text: "No. Its energy shrinks, and it comes to rest." },
      ],
      correctId: "same",
      explanation:
        "The fault is in the method, not in the large angle. Every step adds a little energy, whatever the size of the swing. A small swing only takes longer to look wrong. That makes it more dangerous: you might stop the program before you notice.",
    },
    {
      id: "what-to-trust",
      kicker: "Concept check · Checking",
      question: "You have a new program for a swinging motion, and no exact solution to compare with. What is the best first check?",
      setupPatch: { start: 120, order: "new", dt: "0.01" },
      choices: [
        { id: "look", text: "See whether the curve looks smooth and natural." },
        { id: "conserve", text: "Follow a quantity that must not change." },
        { id: "digits", text: "Print more digits, and see whether they settle." },
      ],
      correctId: "conserve",
      explanation:
        "The wrong pendulum looks smooth and natural for many seconds, and more digits of a wrong number are still wrong. Here the quantity is the energy. It must stay constant for a reason that has nothing to do with the program. So if it drifts, the program is wrong, and you know it at once.",
    },
  ],

  notes: [
    {
      heading: "Why the Order Matters",
      paragraphs: [
        "In the first program the angle moves with the old speed, and the speed changes with the pull at the old angle. Think of a small swing, drawn as a point that goes round a circle of position and speed. Each step goes straight ahead, along the tangent. So it always ends a little outside the circle, and the energy grows.",
        "In the second program the new speed is used at once. One half of the step still goes a little outside, but the other brings the point back. The energy goes up and down within each swing, and does not drift. The method is known as symplectic, or semi-implicit, Euler.",
      ],
      equationLatex: "\\omega' = \\omega - \\frac{g}{l}\\sin\\theta\\,\\Delta t, \\qquad \\theta' = \\theta + \\omega'\\,\\Delta t",
    },
    {
      heading: "Not a Cure for Everything",
      paragraphs: [
        "The exchanged lines suit motions that keep their energy: swings, vibrating atoms, planets. They do not make every calculation better. A skydiver, who loses energy to the air, gains nothing from them.",
        "The angle itself is not exact either. After many swings the program is a little ahead of the true motion, or behind it. You can see the pale pendulum and the blue one drift apart slowly, although both keep their energy.",
      ],
    },
  ],
});
