import { defineLab, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type ActionParams = {
  system: string;
  alpha: number;
  bumps: number;
  duration: number;
};

interface ActionState {
  t: number;
}

type Point = readonly [number, number];

const MASS = 1; // kg
const G = 9.8; // m/s²
const OMEGA = Math.PI; // rad/s: a pendulum 0.99 m long, whose half period is exactly 1 s
const SWING = 0.1; // m, amplitude of the pendulum bob along its arc
const HOLD = 0.5; // s, pause at the end of each run

interface System {
  /** The motion that really happens, and its velocity. */
  q: (t: number, T: number) => number;
  v: (t: number, T: number) => number;
  potential: (q: number) => number;
  /** Height of the change for α = 1, in metres. */
  bump: number;
  /** Factor and unit in which actions are shown. */
  shown: number;
  unit: string;
}

const BALL: System = {
  q: (t, T) => 0.5 * G * t * (T - t),
  v: (t, T) => G * (0.5 * T - t),
  potential: (q) => MASS * G * q,
  bump: 0.5,
  shown: 1,
  unit: "J·s",
};

const PENDULUM: System = {
  q: (t) => SWING * Math.sin(OMEGA * t),
  v: (t) => SWING * OMEGA * Math.cos(OMEGA * t),
  potential: (q) => 0.5 * MASS * OMEGA * OMEGA * q * q,
  bump: 0.05,
  shown: 1000,
  unit: "mJ·s",
};

const systemOf = (p: ActionParams) => (p.system === "pendulum" ? PENDULUM : BALL);

const change = (sys: System, n: number, T: number, t: number) => sys.bump * Math.sin((n * Math.PI * t) / T);
const changeRate = (sys: System, n: number, T: number, t: number) =>
  ((sys.bump * n * Math.PI) / T) * Math.cos((n * Math.PI * t) / T);

/** ∫T dt and ∫V dt along the true path plus α times the change, by Simpson's rule. */
function integrals(sys: System, n: number, T: number, alpha: number): { kinetic: number; potential: number } {
  const steps = 240;
  let kinetic = 0;
  let potential = 0;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * T;
    const weight = (i === 0 || i === steps ? 1 : i % 2 ? 4 : 2) * (T / steps / 3);
    const v = sys.v(t, T) + alpha * changeRate(sys, n, T, t);
    kinetic += weight * 0.5 * MASS * v * v;
    potential += weight * sys.potential(sys.q(t, T) + alpha * change(sys, n, T, t));
  }
  return { kinetic, potential };
}

/** How the action and its two parts differ from those of the true path. */
function difference(sys: System, n: number, T: number, alpha: number) {
  const here = integrals(sys, n, T, alpha);
  const real = integrals(sys, n, T, 0);
  const kinetic = here.kinetic - real.kinetic;
  const potential = here.potential - real.potential;
  return { kinetic, potential, action: kinetic - potential };
}

/** Slope of the action against α at the true path. */
function slopeAtTruePath(sys: System, n: number, T: number): number {
  const h = 1e-3;
  return (difference(sys, n, T, h).action - difference(sys, n, T, -h).action) / (2 * h);
}

const shownNumber = (x: number, digits: number) => (Math.abs(x) < 0.5 * 10 ** -digits ? 0 : x).toFixed(digits);

function buildSketch(): ReadonlyArray<SketchLayer> {
  const path = (a: number, n: number): ReadonlyArray<Point> =>
    Array.from({ length: 61 }, (_, i) => {
      const u = i / 60;
      return [2.4 * u, 4 * u * (1 - u) + a * Math.sin(n * Math.PI * u)] as const;
    });
  return [
    { role: "secondary", points: path(0.35, 1) },
    { role: "accent", points: path(-0.28, 2) },
    { role: "primary", points: path(0, 1) },
  ];
}

export default defineLab<ActionParams, ActionState>({
  id: "stationary-action",
  kind: "demo",
  unit: "Chapter 2.5 · Hamilton's Principle",
  title: "Stationary Action: What Singles Out the True Path?",
  subtitle:
    "Bend the true motion between two fixed ends, and watch what happens to the action: a small bend changes it by almost nothing.",
  tags: ["Hamilton's Principle", "Calculus of Variations", "Stationary Action"],
  sketch: buildSketch,

  lenses: [
    { id: "curve", label: "Action Against α" },
    { id: "parts", label: "Where the Change Comes From" },
  ],

  steps: [
    {
      id: "two-paths",
      title: "1. Same Ends, Same Time, Two Motions",
      prose:
        "A ball is thrown straight up and caught 1 s later. The solid curve is what really happens. The dashed curve starts and ends at the same place and at the same moments, but takes another way: we have added a change δq = α η(t) that is zero at both ends. For each curve, add up L = T − V along the way to get the action S. The dashed curve has the larger one.",
      equationLatex: "\\act[q] = \\int_0^{\\tau}\\left(\\tfrac{1}{2}m\\dot{q}^2 - mgq\\right)\\dd t, \\qquad q \\to q + \\alpha\\,\\eta(t)",
      lens: "curve",
      patch: { system: "ball", alpha: 0.8, bumps: 1, duration: 1 },
    },
    {
      id: "flat-at-zero",
      title: "2. At the True Path the Curve Is Flat",
      prose:
        "Now move α slowly through zero. With α = 0.8 the action rises by 0.39 J·s. With α = 0.1, an eighth of that change, it rises by only 0.006 J·s, a sixty-fourth. Near the true path a small change of the motion has no effect on S to first order. This is what δS = 0 says. Try two and three bumps as well: the curve is steeper, and just as flat at zero.",
      equationLatex: "\\act[q + \\alpha\\eta] = \\act[q] + 0\\cdot\\alpha + (\\ldots)\\,\\alpha^2",
      lens: "curve",
      patch: { system: "ball", alpha: 0.1, bumps: 1, duration: 1 },
    },
    {
      id: "two-large-parts",
      title: "3. Why It Is Flat: Two Large Changes Cancel",
      prose:
        "Look at the two parts of S. With α = 0.3 the ball goes higher, so it must move faster: the kinetic part grows by 0.99 J·s. But it also spends its time higher up, which costs 0.94 J·s of the potential part. The two almost cancel. They do so only around a path that obeys Newton's law, and there for every shape of the change.",
      equationLatex: "\\int_0^{\\tau} m\\dot{q}\\,\\dot{\\eta}\\;\\dd t = \\int_0^{\\tau} mg\\,\\eta\\;\\dd t \\quad\\Longleftrightarrow\\quad m\\ddot{q} = -mg",
      lens: "parts",
      patch: { system: "ball", alpha: 0.3, bumps: 1, duration: 1 },
    },
    {
      id: "short-swing",
      title: "4. A Pendulum, for Less Than Half a Period",
      prose:
        "Change to a pendulum about 1 m long, making small swings. Its half period is 1 s, and we follow it for 0.6 s. Again the curve is flat at α = 0, and every change, with one, two or three bumps, makes the action larger. Here the true path really is the path of least action.",
      equationLatex: "\\act = \\int_0^{\\tau}\\left(\\tfrac{1}{2}m\\dot{q}^2 - \\tfrac{1}{2}m\\omega^2q^2\\right)\\dd t",
      lens: "curve",
      patch: { system: "pendulum", alpha: 0.7, bumps: 1, duration: 0.6 },
    },
    {
      id: "past-half-a-period",
      title: "5. Beyond Half a Period: Stationary, but Not Least",
      prose:
        "Follow the same pendulum for 1.5 s. Now the change with one bump makes the action smaller, while changes with two or three bumps still make it larger. The true path is neither the lowest nor the highest: it is a saddle. But every one of these curves is still flat at α = 0. Nature does not look for the least action. The motion is the path around which the action is stationary.",
      equationLatex: "\\act[q + \\alpha\\eta] - \\act[q] \\;\\propto\\; \\left(\\frac{n^2\\pi^2}{\\tau^2} - \\omega^2\\right)\\alpha^2",
      lens: "curve",
      patch: { system: "pendulum", alpha: 0.7, bumps: 1, duration: 1.5 },
    },
  ],

  defaultParams: { system: "ball", alpha: 0.8, bumps: 1, duration: 1 },

  controls: [
    {
      kind: "segmented",
      key: "system",
      label: "Motion",
      options: [
        { value: "ball", label: "Thrown ball" },
        { value: "pendulum", label: "Pendulum" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "alpha",
      label: "Size of the change α",
      min: -1,
      max: 1,
      step: 0.05,
      digits: 2,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "bumps",
      label: "Shape of the change: bumps n",
      min: 1,
      max: 3,
      step: 1,
      digits: 0,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "duration",
      label: "Time between the ends τ",
      unit: "s",
      min: 0.4,
      max: 1.8,
      step: 0.1,
      digits: 1,
      resetsSimulation: true,
    },
  ],

  dt: 0.01,
  stepsPerFrame: 1, // 0.6 s of motion per second on screen

  init: () => ({ t: 0 }),

  step(s, p, dt) {
    const t = s.t + dt;
    return { t: t > p.duration + HOLD ? 0 : t };
  },

  views(s, p, lens) {
    const sys = systemOf(p);
    const T = p.duration;
    const now = Math.min(s.t, T);
    const real: Point[] = [];
    const trial: Point[] = [];
    for (let i = 0; i <= 100; i++) {
      const t = (i / 100) * T;
      real.push([t, sys.q(t, T)]);
      trial.push([t, sys.q(t, T) + p.alpha * change(sys, p.bumps, T, t)]);
    }
    const isBall = p.system !== "pendulum";
    const paths: ViewDescriptor = {
      kind: "plot2d",
      id: "two-paths",
      title: isBall ? "Height of the Ball Against Time" : "Position of the Bob Along Its Arc Against Time",
      caption: isBall
        ? "Shown at 0.6 of real speed · Both motions leave and return together · For α = 1 the change is 0.5 m high"
        : "Shown at 0.6 of real speed · Both motions share their ends · Small swings of 0.1 m; for α = 1 the change is 0.05 m",
      domain: { x: [0, T], y: isBall ? [-0.6, (G * T * T) / 8 + 0.65] : [-0.17, 0.17] },
      axisLabels: { x: "t (s)", y: "q (m)" },
      series: [
        { label: "Changed", points: trial, tone: "secondary", style: "dashed" },
        { label: "True", points: real, tone: "primary" },
      ],
      markers: [
        { at: [0, sys.q(0, T)], tone: "neutral" },
        { at: [T, sys.q(T, T)], tone: "neutral" },
        { at: [now, sys.q(now, T) + p.alpha * change(sys, p.bumps, T, now)], tone: "secondary" },
        { at: [now, sys.q(now, T)], tone: "primary" },
      ],
    };

    if (lens === "parts") {
      const d = difference(sys, p.bumps, T, p.alpha);
      const top = Math.max(...[-1, 1].map((a) => Math.abs(difference(sys, p.bumps, T, a).kinetic) * sys.shown));
      return [
        paths,
        {
          kind: "bars",
          id: "action-parts",
          title: "Change of the Action, Part by Part",
          caption: "Changed path minus true path · The action is the kinetic part minus the potential part",
          range: [-1.1 * top, 1.1 * top],
          unit: sys.unit,
          bars: [
            { label: "Kinetic part: change of ∫T dt", value: d.kinetic * sys.shown, tone: "primary" },
            { label: "Potential part: change of −∫V dt", value: -d.potential * sys.shown, tone: "potential" },
            { label: "Sum: change of S", value: d.action * sys.shown, tone: "force" },
          ],
        },
      ];
    }

    const curveFor = (n: number): Point[] =>
      Array.from({ length: 41 }, (_, i) => {
        const a = -1 + i / 20;
        return [a, difference(sys, n, T, a).action * sys.shown] as const;
      });
    const others = [1, 2, 3].filter((n) => n !== p.bumps);
    const atOne = Math.abs(difference(sys, p.bumps, T, 1).action);
    const top = 1.3 * sys.shown * Math.max(atOne, 0.1 * Math.abs(difference(sys, 3, T, 1).action));
    return [
      paths,
      {
        kind: "plot2d",
        id: "action-curve",
        title: "Change of the Action Against the Size of the Bend",
        caption: "S of the changed path minus S of the true path · Grey: the other two shapes",
        domain: { x: [-1, 1], y: [-top, top] },
        axisLabels: { x: "α", y: `S − S_true (${sys.unit})` },
        series: [
          ...others.map((n) => ({ points: curveFor(n), tone: "muted" as const })),
          { points: curveFor(p.bumps), tone: "force" as const },
        ],
        horizontalRules: [{ y: 0, tone: "reference", style: "dashed" }],
        markers: [
          { at: [0, 0], tone: "primary" },
          { at: [p.alpha, difference(sys, p.bumps, T, p.alpha).action * sys.shown], tone: "secondary" },
        ],
      },
    ];
  },

  meters(_s, p) {
    const sys = systemOf(p);
    const d = difference(sys, p.bumps, p.duration, p.alpha);
    const effect = shownNumber(d.action * sys.shown, 3);
    const verdict = Number(effect) > 0 ? "larger" : Number(effect) < 0 ? "smaller" : "the same";
    return [
      { id: "change", label: "Change of S", value: effect, unit: sys.unit },
      { id: "verdict", label: "Action of the changed path", value: verdict },
      { id: "kinetic", label: "Kinetic part", value: shownNumber(d.kinetic * sys.shown, 3), unit: sys.unit },
      { id: "potential", label: "Potential part", value: shownNumber(-d.potential * sys.shown, 3), unit: sys.unit },
      {
        id: "slope",
        label: "Slope of S at α = 0",
        value: shownNumber(slopeAtTruePath(sys, p.bumps, p.duration) * sys.shown, 3),
        unit: sys.unit,
        tone: "ok",
      },
    ];
  },

  challenges: [
    {
      id: "smaller-action",
      kicker: "Concept Check · Stationary or Least?",
      question:
        "A pendulum with a half period of 1 s is followed for 1.6 s between fixed ends. You bend its path a little, with one bump, and find that the action becomes smaller. What follows?",
      mathLatex: "\\delta\\act = 0 \\quad\\text{for all }\\delta q\\text{ that vanish at both ends}",
      setupPatch: { system: "pendulum", alpha: 0.3, bumps: 1, duration: 1.6 },
      choices: [
        {
          id: "not-true-path",
          text: "The path you started from was not the true one, because the true path has the least action.",
        },
        {
          id: "still-stationary",
          text: "Nothing is wrong. The principle asks only that S does not change to first order, and the slope at α = 0 is still zero.",
        },
        {
          id: "principle-fails",
          text: "Hamilton's principle holds only for motions shorter than half a period.",
        },
      ],
      correctId: "still-stationary",
      explanation:
        "Hamilton's principle says that S is stationary, not that it is least. Halve α and the change of S falls to a quarter, so there is no first-order part, and Lagrange's equation follows as before. The first choice is the usual mistake, and the name “least action” invites it. For motions that are short enough, the true path does have the least action.",
    },
  ],

  notes: [
    {
      heading: "Why the First-Order Change Vanishes",
      paragraphs: [
        "Add α η(t) to the path and keep the part proportional to α. Integration by parts moves the time derivative from η to the momentum, and the boundary term is zero because η vanishes at both ends. What is left contains Lagrange's equation as a factor.",
        "So the slope of S at α = 0 is zero for every shape η exactly when the path obeys Lagrange's equation. The demo measures this slope; it is not put in by hand.",
      ],
      equationLatex:
        "\\left.\\dv{\\act}{\\alpha}\\right|_{0} = \\int_0^{\\tau}\\left[\\pdv{\\lag}{q} - \\dv{}{t}\\left(\\pdv{\\lag}{\\dot{q}}\\right)\\right]\\eta\\,\\dd t = 0",
    },
    {
      heading: "Minimum or Saddle",
      paragraphs: [
        "For the ball, V is linear in q. The only second-order part is then the kinetic energy of the change itself, which is never negative: the true path always has the least action.",
        "For the pendulum the potential energy of the change is subtracted. A change with n bumps of height h alters the action by the amount below. For τ shorter than half a period every shape raises S. Beyond half a period the slow change with one bump lowers it, while quick changes still raise it.",
        "At exactly half a period the change with one bump costs nothing. It turns one true swing into another of different amplitude, and all small swings meet again after half a period.",
      ],
      equationLatex: "\\Delta\\act = \\frac{m h^2 \\tau}{4}\\left(\\frac{n^2\\pi^2}{\\tau^2} - \\omega^2\\right)\\alpha^2",
    },
  ],
});
