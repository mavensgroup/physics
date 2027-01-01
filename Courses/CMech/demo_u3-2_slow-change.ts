import { defineLab, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type SlowParams = {
  finalLength: number;
  changeTime: number;
  moment: string;
};

interface SlowState {
  t: number;
  theta: number;
  p: number; // canonical momentum m l² θ̇
  energy: ReadonlyArray<readonly [number, number]>;
  frequency: ReadonlyArray<readonly [number, number]>;
  action: ReadonlyArray<readonly [number, number]>;
  loop: ReadonlyArray<readonly [number, number]>;
}

const MASS = 1; // kg
const G = 9.8; // m/s²
const L0 = 1; // m
const THETA0 = 0.15; // rad
const OMEGA0 = Math.sqrt(G / L0);
const PERIOD0 = (2 * Math.PI) / OMEGA0; // 2.0 s
const E0 = 0.5 * MASS * G * L0 * THETA0 * THETA0;
const P0 = MASS * L0 * L0 * OMEGA0 * THETA0;
const TAIL = 4 * PERIOD0; // how long the pendulum is followed after the change

/** The change begins after two swings, at the end of a swing or a quarter of a period later, at the bottom. */
const startOf = (q: SlowParams) => (q.moment === "bottom" ? 2.25 : 2) * PERIOD0;
const endOf = (q: SlowParams) => startOf(q) + q.changeTime;
const runTime = (q: SlowParams) => endOf(q) + TAIL;

/** Length of the string. `after` settles its value at the moment of a sudden change. */
function lengthAt(q: SlowParams, t: number, after: boolean): number {
  const from = startOf(q);
  if (t < from || (t === from && !after)) return L0;
  if (t >= endOf(q)) return q.finalLength;
  return L0 + ((q.finalLength - L0) * (t - from)) / q.changeTime;
}

const omegaAt = (length: number) => Math.sqrt(G / length);

/** Energy of a small swing, measured from the lowest point that the string allows. */
const energyOf = (theta: number, p: number, length: number) =>
  (p * p) / (2 * MASS * length * length) + 0.5 * MASS * G * length * theta * theta;

/** Hamilton's equations over the time h, with fourth-order Runge–Kutta. The length has no jump inside the interval. */
function swing(q: SlowParams, t: number, theta: number, p: number, h: number): readonly [number, number] {
  const rate = (at: number, x: number, y: number, after: boolean) => {
    const length = lengthAt(q, at, after);
    return [y / (MASS * length * length), -MASS * G * length * x] as const;
  };
  const a = rate(t, theta, p, true);
  const b = rate(t + h / 2, theta + (h / 2) * a[0], p + (h / 2) * a[1], true);
  const c = rate(t + h / 2, theta + (h / 2) * b[0], p + (h / 2) * b[1], true);
  const d = rate(t + h, theta + h * c[0], p + h * c[1], false);
  return [theta + (h / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), p + (h / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1])];
}

/** Everything the figures and readings need at one moment, relative to the start. */
function relative(s: SlowState, q: SlowParams) {
  const length = lengthAt(q, s.t, true);
  const energy = energyOf(s.theta, s.p, length) / E0;
  const frequency = omegaAt(length) / OMEGA0;
  return { length, energy, frequency, action: energy / frequency, swing: Math.sqrt((energy * L0) / length) };
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const ellipse = (a: number, b: number) =>
    Array.from({ length: 61 }, (_, i) => [a * Math.cos((i * Math.PI) / 30), b * Math.sin((i * Math.PI) / 30)] as const);
  return [
    { role: "secondary", points: ellipse(0.7, 1) },
    { role: "primary", points: ellipse(1.2, 0.583) },
  ];
}

export default defineLab<SlowParams, SlowState>({
  id: "slowly-changing-pendulum",
  kind: "demo",
  unit: "Chapter 3.4 · Action–Angle Variables",
  title: "What Survives When a Pendulum's Length Slowly Changes?",
  subtitle:
    "Pull the string in, or let it out, while the pendulum swings. Its energy and its frequency both change, but if the change is slow enough, their ratio does not.",
  tags: ["Adiabatic Invariant", "Action", "Phase Space"],
  sketch: buildSketch,

  lenses: [
    { id: "time", label: "E, ω and E/ω" },
    { id: "phase", label: "Phase Space" },
  ],

  steps: [
    {
      id: "slow",
      title: "1. Pull the String In Slowly",
      prose:
        "A pendulum 1 m long makes small swings, one every 2 s. After two swings we pull in the string to half its length, taking 30 s. The energy E grows, because the hand does work against the pull of the string. The frequency ω grows as well. Both end 41% higher. But look at E/ω: it wavers a little and stays where it was.",
      equationLatex: "\\omega = \\sqrt{\\frac{g}{\\ell}}, \\qquad \\frac{E}{\\omega} \\approx \\text{const}",
      lens: "time",
      patch: { finalLength: 0.5, changeTime: 30, moment: "end" },
    },
    {
      id: "area",
      title: "2. The Same Thing in Phase Space",
      prose:
        "The same change, seen in the plane of θ and p. The dashed loop is the swing at the start. As the string gets shorter, the loop becomes wider and lower, since the pendulum swings through a larger angle. Its area does not change. The area of the loop is 2πE/ω: it is the action, up to the factor 2π.",
      equationLatex: "\\oint p\\,\\dd\\theta = 2\\pi\\,\\frac{E}{\\omega}",
      lens: "phase",
      patch: { finalLength: 0.5, changeTime: 30, moment: "end" },
    },
    {
      id: "sudden-bottom",
      title: "3. The Same Change in an Instant, at the Bottom",
      prose:
        "Now halve the length in an instant, just as the bob passes through the lowest point. The pull points at the pivot, so p does not change, but the kinetic energy p²/(2mℓ²) becomes four times larger. The energy is now 4 times what it was, and E/ω is 2.8 times what it was.",
      equationLatex: "\\frac{E}{\\omega} \\;\\to\\; \\frac{4E}{\\sqrt{2}\\,\\omega} = 2.8\\,\\frac{E}{\\omega}",
      lens: "time",
      patch: { finalLength: 0.5, changeTime: 0, moment: "bottom" },
    },
    {
      id: "sudden-end",
      title: "4. And in an Instant, at the End of a Swing",
      prose:
        "Do the same at the end of a swing, where the bob is at rest. The angle stays as it is, and the potential energy ½mgℓθ² is halved. This time E falls to half and E/ω to 0.35 of its value. The final length is the same as before, but the outcome is not: after a fast change, it depends on the moment you choose.",
      equationLatex: "\\frac{E}{\\omega} \\;\\to\\; \\frac{E/2}{\\sqrt{2}\\,\\omega} = 0.35\\,\\frac{E}{\\omega}",
      lens: "time",
      patch: { finalLength: 0.5, changeTime: 0, moment: "end" },
    },
    {
      id: "how-slow",
      title: "5. How Slow Is Slow Enough?",
      prose:
        "Let the change take 2 s, the time of one swing. E/ω is no longer kept exactly, but it already ends within about 14 per cent of its first value, whatever the moment. Move the slider to 10 s, five swings: two or three per cent. To 30 s: well under one. Slow means slow compared with one swing, not slow for the hand that pulls.",
      equationLatex: "\\left|\\frac{\\dot{\\ell}}{\\ell}\\right| \\ll \\omega",
      lens: "time",
      patch: { finalLength: 0.5, changeTime: 2, moment: "bottom" },
    },
  ],

  defaultParams: { finalLength: 0.5, changeTime: 30, moment: "end" },

  controls: [
    {
      kind: "slider",
      key: "changeTime",
      label: "Time taken by the change",
      unit: "s",
      min: 0,
      max: 40,
      step: 1,
      digits: 0,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "finalLength",
      label: "Final length of the string",
      unit: "m",
      min: 0.5,
      max: 1.6,
      step: 0.05,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "segmented",
      key: "moment",
      label: "The change begins",
      options: [
        { value: "end", label: "At the end of a swing" },
        { value: "bottom", label: "At the bottom" },
      ],
      resetsSimulation: true,
    },
  ],

  dt: 0.005,
  stepsPerFrame: 8, // 2.4 s of motion per second on screen

  init: () => ({
    t: 0,
    theta: THETA0,
    p: 0,
    energy: [[0, 1]],
    frequency: [[0, 1]],
    action: [[0, 1]],
    loop: [[THETA0, 0]],
  }),

  step(s, q, dt) {
    const stop = runTime(q);
    if (s.t >= stop) return s;
    let { t, theta, p } = s;
    const target = Math.min(t + dt, stop);
    // Stop exactly where the change begins and ends, so that no jump lies inside an interval
    for (const next of [startOf(q), endOf(q), target].filter((at) => at > t && at <= target).sort((a, b) => a - b)) {
      if (next <= t) continue;
      [theta, p] = swing(q, t, theta, p, next - t);
      t = next;
    }
    const now = { ...s, t, theta, p };
    const loop = [...s.loop.slice(-449), [theta, p] as const];
    // A point every 0.02 s is enough for the curves against time
    if (t < stop && t - s.energy[s.energy.length - 1]![0] < 0.0199) return { ...now, loop };
    const r = relative(now, q);
    return {
      ...now,
      loop,
      energy: [...s.energy, [t, r.energy]],
      frequency: [...s.frequency, [t, r.frequency]],
      action: [...s.action, [t, r.action]],
    };
  },

  data: {
    note: `m = ${MASS} kg, g = ${G} m/s^2, length at the start ${L0} m, let go at ${THETA0} rad`,
    columns: ["t (s)", "theta (rad)", "p_theta (kg m^2/s)", "E / E at the start", "omega / omega at the start"],
    row: (s, q) => [s.t, s.theta, s.p, relative(s, q).energy, relative(s, q).frequency],
  },

  views(s, q, lens) {
    const { length } = relative(s, q);
    const bob = [length * Math.sin(s.theta), -length * Math.cos(s.theta)] as const;
    const reach = Math.max(L0, q.finalLength);
    const pendulum: ViewDescriptor = {
      kind: "scene2d",
      id: "pendulum",
      title: "The Pendulum",
      caption: "Shown 2.4 times faster than real time · The string is pulled in or let out at the pivot",
      domain: { x: [-0.95, 0.95], y: [-reach - 0.2, 0.25] },
      axisLabels: { x: "x (m)", y: "y (m)" },
      items: [
        { type: "curve", points: [[-0.35, 0], [0.35, 0]], tone: "neutral", emphasis: "strong" },
        { type: "curve", points: [[0, 0], [0, -length]], tone: "muted", style: "dashed", emphasis: "faint" },
        { type: "curve", points: [[0, 0], bob], tone: "neutral" },
        { type: "body", at: bob, tone: "primary", size: "lg" },
      ],
    };

    if (lens === "phase") {
      const first = Array.from({ length: 73 }, (_, i) => {
        const a = (i / 72) * 2 * Math.PI;
        return [THETA0 * Math.cos(a), P0 * Math.sin(a)] as const;
      });
      // Room for the largest loop, which a sudden change makes: wide for a shorter string, tall for a longer one
      const wide = 1.08 * THETA0 * Math.max(1, L0 / q.finalLength) ** 1.5;
      const tall = 1.08 * P0 * Math.max(1, q.finalLength / L0) ** 1.5;
      return [
        pendulum,
        {
          kind: "plot2d",
          id: "phase-space",
          title: "The Loop in Phase Space",
          caption: "Dashed: the swing at the start · Solid: the last swing or two",
          domain: { x: [-wide, wide], y: [-tall, tall] },
          axisLabels: { x: "θ (rad)", y: "p (kg m²/s)" },
          series: [
            { label: "Start", points: first, tone: "muted", style: "dashed" },
            { label: "Now", points: s.loop, tone: "primary" },
          ],
          markers: [{ at: [s.theta, s.p], tone: "primary" }],
        },
      ];
    }

    const highest = [...s.energy, ...s.action].reduce((top, [, y]) => Math.max(top, 1.1 * y), 1.6);
    return [
      pendulum,
      {
        kind: "plot2d",
        id: "ratios",
        title: "Energy, Frequency and Their Ratio, Compared With the Start",
        caption: "Each is divided by its first value · The change begins after two swings",
        domain: { x: [0, runTime(q)], y: [0, highest] },
        axisLabels: { x: "t (s)", y: "ratio" },
        series: [
          { label: "E", points: s.energy, tone: "secondary" },
          { label: "ω", points: s.frequency, tone: "reference", style: "dashed" },
          { label: "E/ω", points: s.action, tone: "potential" },
        ],
        horizontalRules: [{ y: 1, tone: "muted", style: "dashed" }],
      },
    ];
  },

  meters(s, q) {
    const r = relative(s, q);
    return [
      { id: "length", label: "Length", value: r.length.toFixed(2), unit: "m" },
      { id: "energy", label: "E, compared with the start", value: r.energy.toFixed(3), unit: "×" },
      { id: "frequency", label: "ω, compared with the start", value: r.frequency.toFixed(3), unit: "×" },
      {
        id: "action",
        label: "E/ω, compared with the start",
        value: r.action.toFixed(3),
        unit: "×",
        tone: Math.abs(r.action - 1) < 0.05 ? "ok" : "warn",
      },
      { id: "swing", label: "Largest angle", value: (THETA0 * r.swing).toFixed(3), unit: "rad" },
    ];
  },

  challenges: [
    {
      id: "let-out-slowly",
      kicker: "Concept Check · Letting the String Out",
      question:
        "In the steps the string was pulled in. Now do the opposite: let it out slowly, from 1 m to 1.55 m, while the pendulum swings. The frequency falls by 20%. What happens to the energy of the swing?",
      setupPatch: { finalLength: 1.55, changeTime: 30, moment: "end" },
      choices: [
        { id: "conserved", text: "It stays the same, because the change is slow and nothing rubs." },
        { id: "rises", text: "It rises, because the bob ends up lower than where it started." },
        { id: "falls", text: "It falls by 20% too, in step with the frequency of the swing." },
      ],
      correctId: "falls",
      explanation:
        "A slow change keeps E/ω, not E. So E falls in step with ω, by 20%. The string pulls on the bob a little harder than its weight, on average, because the bob moves on a curve. When the string is let out, this extra pull takes energy from the swing. The energy of the swing is measured from the lowest point, so the lowering of the bob as a whole does not count.",
    },
  ],

  notes: [
    {
      heading: "Why E/ω and Not E",
      paragraphs: [
        "While the length changes, H depends on time, and E changes at the rate ∂H/∂t. For small swings H = p²/(2mℓ²) + ½mgℓθ². Averaged over one swing, kinetic and potential energy are each E/2, so E changes in proportion to ℓ^(−1/2). That is exactly how ω changes.",
        "The average may be used only if ℓ hardly changes during one swing. A quantity that survives every slow enough change is called an adiabatic invariant.",
      ],
      equationLatex:
        "\\dv{E}{t} = \\left\\langle\\pdv{\\ham}{\\ell}\\right\\rangle\\dot{\\ell} = \\left(-\\frac{E}{\\ell} + \\frac{E}{2\\ell}\\right)\\dot{\\ell} = -\\frac{E}{2\\ell}\\,\\dot{\\ell} \\quad\\Longrightarrow\\quad \\frac{E}{\\omega} = \\text{const}",
    },
    {
      heading: "What Else Follows",
      paragraphs: [
        "With E/ω fixed, the largest angle changes as ℓ^(−3/4). Halving the length makes it 1.7 times larger. The demo uses the equations for small swings throughout.",
        "In the old quantum theory the action of a periodic motion is a whole number times h. A slow change cannot alter a whole number, and this is why the action was the quantity to quantise.",
      ],
      equationLatex: "\\theta_{\\max} \\propto \\ell^{-3/4}, \\qquad \\oint p\\,\\dd q = nh",
    },
  ],
});
