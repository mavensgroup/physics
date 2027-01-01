import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type RocketParams = {
  payload: number;
  tankPercent: number;
  splitPercent: number;
  exhaust: number;
  gravity: string;
};

/** One rocket in flight. Masses in tonnes, speeds in km/s, momenta in tonne km/s. */
interface Rocket {
  v: number;
  mass: number;
  fuel: ReadonlyArray<number>; // left in each stage, the first stage first
  stage: number; // the stage that is burning, or that burned last
  pGas: number;
  gone: number; // mass of all the gas sent out
  pDropped: number;
  dropped: number;
  dropTime: number;
}

interface RocketState {
  t: number;
  one: Rocket;
  two: Rocket;
  traceOne: ReadonlyArray<readonly [number, number]>;
  traceTwo: ReadonlyArray<readonly [number, number]>;
}

interface Stage {
  fuel: number;
  tank: number;
}

const M0 = 100; // tonnes at launch
const G = 9.8e-3; // km/s²
const LIFT = 1.4; // thrust divided by the weight at launch
const ORBIT = 7.8; // km/s, speed of a low orbit

const gravityOf = (p: RocketParams) => (p.gravity === "on" ? G : 0);

/** Fuel burned per second, chosen so that the thrust is 1.4 times the weight at launch. */
const burnRate = (p: RocketParams) => (LIFT * M0 * G) / p.exhaust;

/** Shares out the same fuel and the same tank mass over the stages. */
function stagesOf(p: RocketParams, count: 1 | 2): ReadonlyArray<Stage> {
  const total = M0 - p.payload;
  const tank = p.tankPercent / 100;
  const shares = count === 1 ? [1] : [p.splitPercent / 100, 1 - p.splitPercent / 100];
  return shares.map((share) => ({ fuel: (1 - tank) * share * total, tank: tank * share * total }));
}

const allFuel = (p: RocketParams) => (1 - p.tankPercent / 100) * (M0 - p.payload);

/** The rocket equation, applied to each stage in turn. */
function finalSpeed(p: RocketParams, stages: ReadonlyArray<Stage>): number {
  let mass = M0;
  let v = -gravityOf(p) * (allFuel(p) / burnRate(p));
  for (const s of stages) {
    v += p.exhaust * Math.log(mass / (mass - s.fuel));
    mass -= s.fuel + s.tank;
  }
  return v;
}

function launch(stages: ReadonlyArray<Stage>): Rocket {
  return { v: 0, mass: M0, fuel: stages.map((s) => s.fuel), stage: 0, pGas: 0, gone: 0, pDropped: 0, dropped: 0, dropTime: -1 };
}

/** Burns for the time h, with fuel left for all of it: fourth-order Runge–Kutta for the speed and the momentum of the gas. */
function burn(r: Rocket, p: RocketParams, h: number): Rocket {
  const mu = burnRate(p);
  const g = gravityOf(p);
  const accel = (s: number) => (p.exhaust * mu) / (r.mass - mu * s) - g;
  const gasForce = (s: number, v: number) => mu * (v - p.exhaust) - (r.gone + mu * s) * g;
  const a1 = accel(0);
  const a2 = accel(h / 2);
  const a4 = accel(h);
  const v2 = r.v + (h / 2) * a1;
  const v3 = r.v + (h / 2) * a2;
  const v4 = r.v + h * a2;
  const f = gasForce(0, r.v) + 2 * gasForce(h / 2, v2) + 2 * gasForce(h / 2, v3) + gasForce(h, v4);
  return {
    ...r,
    v: r.v + (h / 6) * (a1 + 4 * a2 + a4),
    mass: r.mass - mu * h,
    fuel: r.fuel.map((left, i) => (i === r.stage ? left - mu * h : left)),
    pGas: r.pGas + (h / 6) * f,
    gone: r.gone + mu * h,
    pDropped: r.pDropped - r.dropped * g * h,
  };
}

/** Moves one rocket on by dt. A stage that runs dry in between is dropped at that very moment. */
function fly(start: Rocket, stages: ReadonlyArray<Stage>, p: RocketParams, t: number, dt: number): Rocket {
  const mu = burnRate(p);
  let r = start;
  let left = dt;
  while (left > 1e-12) {
    const burnable = r.fuel[r.stage]! / mu;
    if (burnable > left) return burn(r, p, left);
    r = burn(r, p, burnable);
    left -= burnable;
    if (r.stage === stages.length - 1) return { ...r, fuel: r.fuel.map(() => 0) };
    const tank = stages[r.stage]!.tank;
    r = {
      ...r,
      mass: r.mass - tank,
      stage: r.stage + 1,
      pDropped: r.pDropped + tank * r.v,
      dropped: r.dropped + tank,
      dropTime: t + dt - left,
    };
  }
  return r;
}

/** Momentum of rocket, gas and dropped tank together, less what gravity has given them, as a share of M_0 u. */
function momentumBalance(r: Rocket, p: RocketParams, t: number): number {
  return (r.mass * r.v + r.pGas + r.pDropped + M0 * gravityOf(p) * t) / (M0 * p.exhaust);
}

const TALL = 3; // height in the drawing of all the stages together
const HALF_WIDTH = 0.42;

function drawRocket(r: Rocket, stages: ReadonlyArray<Stage>, x: number, t: number, burning: boolean, tone: "primary" | "secondary", name: string): Scene2DItem[] {
  const items: Scene2DItem[] = [];
  const total = stages.reduce((sum, s) => sum + s.fuel, 0);
  let y = 0;
  stages.forEach((s, i) => {
    const height = (TALL * s.fuel) / total;
    const fallen = i < r.stage ? 0.012 * (t - r.dropTime) ** 2 + 0.1 : 0;
    const base = y - fallen;
    y += height;
    if (base + height < -1.1) return;
    const level = (height * r.fuel[i]!) / s.fuel;
    if (level > 1e-3) {
      items.push({
        type: "polygon",
        points: [[x - HALF_WIDTH, base], [x + HALF_WIDTH, base], [x + HALF_WIDTH, base + level], [x - HALF_WIDTH, base + level]],
        tone,
      });
    }
    items.push({
      type: "curve",
      points: [[x - HALF_WIDTH, base], [x + HALF_WIDTH, base], [x + HALF_WIDTH, base + height], [x - HALF_WIDTH, base + height], [x - HALF_WIDTH, base]],
      tone: i < r.stage ? "muted" : "neutral",
      emphasis: "strong",
    });
    if (i === r.stage && burning) items.push({ type: "vector", from: [x, base], to: [x, base - 0.75], tone: "force", label: "gas" });
  });
  items.push(
    { type: "curve", points: [[x - HALF_WIDTH, y], [x, y + 0.5], [x + HALF_WIDTH, y]], tone: "neutral", emphasis: "strong" },
    { type: "body", at: [x, y + 0.62], tone, size: "sm", label: name },
  );
  return items;
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const curve = (jump: boolean) =>
    Array.from({ length: 61 }, (_, i) => {
      const s = i / 60;
      const first = -Math.log(1 - 0.86 * Math.min(s, jump ? 0.75 : 1));
      const second = jump && s > 0.75 ? -Math.log(1 - 0.75 * ((s - 0.75) / 0.25)) : 0;
      return [2.4 * s, 0.8 * (first + second)] as const;
    });
  return [
    { role: "secondary", points: curve(false) },
    { role: "primary", points: curve(true) },
  ];
}

export default defineLab<RocketParams, RocketState>({
  id: "rocket-stages",
  kind: "exercise",
  unit: "Chapter 1.3 · Variable Mass",
  title: "Why Rockets Have Stages",
  subtitle:
    "Two rockets carry the same payload, the same fuel and the same mass of tanks. One of them drops its first tank when it is empty. How much does that change?",
  tags: ["Rocket Equation", "Variable Mass", "Staging"],
  sketch: buildSketch,

  lenses: [
    { id: "speed", label: "Speed Against Time" },
    { id: "split", label: "Sharing Out the Fuel" },
  ],

  defaultParams: { payload: 4, tankPercent: 10, splitPercent: 50, exhaust: 3, gravity: "off" },

  controls: [
    {
      kind: "slider",
      key: "splitPercent",
      label: "Share of the fuel in the first stage",
      unit: "%",
      min: 10,
      max: 95,
      step: 5,
      digits: 0,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "tankPercent",
      label: "Tanks and engines, share of each stage",
      unit: "%",
      min: 5,
      max: 20,
      step: 1,
      digits: 0,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "payload",
      label: "Payload, of 100 t at launch",
      unit: "t",
      min: 1,
      max: 10,
      step: 1,
      digits: 0,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "exhaust",
      label: "Speed of the gas u_ex",
      unit: "km/s",
      min: 2.5,
      max: 4.5,
      step: 0.5,
      digits: 1,
      resetsSimulation: true,
    },
    {
      kind: "segmented",
      key: "gravity",
      label: "Gravity",
      options: [
        { value: "off", label: "None" },
        { value: "on", label: "9.8 m/s², climbing straight up" },
      ],
      resetsSimulation: true,
    },
  ],

  presets: [
    { label: "Equal halves", patch: { payload: 4, tankPercent: 10, splitPercent: 50, exhaust: 3, gravity: "off" } },
    { label: "Most of the fuel first (85%)", patch: { payload: 4, tankPercent: 10, splitPercent: 85, exhaust: 3, gravity: "off" } },
    { label: "Heavy tanks (20%)", patch: { payload: 4, tankPercent: 20, splitPercent: 85, exhaust: 3, gravity: "off" } },
    { label: "With gravity", patch: { payload: 4, tankPercent: 10, splitPercent: 85, exhaust: 3, gravity: "on" } },
  ],

  dt: 0.1,
  stepsPerFrame: 4, // 24 s of flight per second on screen

  init(p) {
    return {
      t: 0,
      one: launch(stagesOf(p, 1)),
      two: launch(stagesOf(p, 2)),
      traceOne: [[0, 0]],
      traceTwo: [[0, 0]],
    };
  },

  step(s, p, dt) {
    const end = allFuel(p) / burnRate(p);
    if (s.t >= end) return s;
    const h = Math.min(dt, end - s.t);
    const one = fly(s.one, stagesOf(p, 1), p, s.t, h);
    const two = fly(s.two, stagesOf(p, 2), p, s.t, h);
    const t = h < dt ? end : s.t + h;
    return { t, one, two, traceOne: [...s.traceOne, [t, one.v]], traceTwo: [...s.traceTwo, [t, two.v]] };
  },

  data: {
    columns: ["t (s)", "v with one stage (km/s)", "v with two stages (km/s)"],
    row: (s) => [s.t, s.one.v, s.two.v],
  },

  views(s, p, lens) {
    const end = allFuel(p) / burnRate(p);
    const burning = s.t < end;
    const drawing: ViewDescriptor = {
      kind: "scene2d",
      id: "rockets",
      title: "The Two Rockets, Each Seen From Alongside",
      caption: "Filled part: fuel left · Not to scale, and shown 24 times faster than real time",
      domain: { x: [-2.4, 2.4], y: [-1.1, 4.1] },
      axisLabels: { x: "", y: "" },
      items: [
        ...drawRocket(s.one, stagesOf(p, 1), -1.1, s.t, burning, "secondary", "one stage"),
        ...drawRocket(s.two, stagesOf(p, 2), 1.1, s.t, burning, "primary", "two stages"),
      ],
    };

    if (lens === "split") {
      const curve = Array.from({ length: 86 }, (_, i) => {
        const splitPercent = 10 + i;
        return [splitPercent, finalSpeed(p, stagesOf({ ...p, splitPercent }, 2))] as const;
      });
      const single = finalSpeed(p, stagesOf(p, 1));
      const speeds = curve.map(([, v]) => v);
      const low = Math.min(single, ...speeds);
      const high = Math.max(...speeds);
      return [
        drawing,
        {
          kind: "plot2d",
          id: "final-speed",
          title: "Final Speed Against the Share of Fuel in the First Stage",
          caption: "From the rocket equation, stage by stage · Dashed: the rocket with one stage",
          domain: { x: [10, 95], y: [low - 0.4, high + 0.4] },
          axisLabels: { x: "Share in the first stage (%)", y: "Final speed (km/s)" },
          series: [{ label: "Two stages", points: curve, tone: "primary" }],
          horizontalRules: [{ y: single, tone: "secondary", style: "dashed", label: "One stage" }],
          markers: [{ at: [p.splitPercent, finalSpeed(p, stagesOf(p, 2))], tone: "primary" }],
        },
      ];
    }

    const top = Math.max(ORBIT + 0.8, 1.1 * finalSpeed(p, stagesOf(p, 2)));
    return [
      drawing,
      {
        kind: "plot2d",
        id: "speed",
        title: "Speed Against Time",
        caption: "One stage and two: the same fuel, burned at the same rate · Dashed: 7.8 km/s, the speed of a low orbit",
        domain: { x: [0, 1.04 * end], y: [0, top] },
        axisLabels: { x: "t (s)", y: "v (km/s)" },
        series: [
          { label: "One", points: s.traceOne, tone: "secondary" },
          { label: "Two", points: s.traceTwo, tone: "primary" },
        ],
        horizontalRules: [{ y: ORBIT, tone: "reference", style: "dashed", label: "Orbit" }],
        markers: [
          { at: [s.t, s.one.v], tone: "secondary" },
          { at: [s.t, s.two.v], tone: "primary" },
        ],
      },
    ];
  },

  meters(s, p) {
    const error = Math.max(Math.abs(momentumBalance(s.one, p, s.t)), Math.abs(momentumBalance(s.two, p, s.t)));
    return [
      { id: "time", label: "Time", value: s.t.toFixed(0), unit: "s" },
      { id: "one", label: "Speed, one stage", value: s.one.v.toFixed(2), unit: "km/s" },
      { id: "two", label: "Speed, two stages", value: s.two.v.toFixed(2), unit: "km/s" },
      { id: "final", label: "Two stages, final (formula)", value: finalSpeed(p, stagesOf(p, 2)).toFixed(2), unit: "km/s" },
      {
        id: "balance",
        label: "Momentum balance, error",
        value: (100 * error).toFixed(4),
        unit: "%",
        tone: error < 1e-6 ? "ok" : "warn",
      },
    ];
  },

  challenges: [
    {
      id: "drop-the-tank",
      kicker: "Prediction 1 · The Same Fuel, One Stage or Two",
      question:
        "Two rockets start from rest in free space. Both have 100 t at launch, a payload of 4 t, and the same fuel in tanks of the same total mass. The first keeps its tank to the end. The second has two equal stages, and drops the first tank when it is empty. Which is faster when all the fuel is gone?",
      setupPatch: { payload: 4, tankPercent: 10, splitPercent: 50, exhaust: 3, gravity: "off" },
      choices: [
        { id: "two-faster", text: "The one with two stages, because its second burn does not push an empty tank." },
        { id: "same", text: "Neither: the same fuel leaves at the same speed, so it gives the same push." },
        { id: "one-faster", text: "The one with one stage, because the other throws away mass that has momentum." },
      ],
      correctId: "two-faster",
      explanation:
        "The rocket with two stages reaches 7.03 km/s, the other 5.99 km/s. The gas gives both the same push, but the change of speed depends on the mass that is pushed. Dropping the tank does not slow the rocket: the tank leaves with the rocket's own velocity and takes only its own share of the momentum. After that, the same push acts on less mass.",
    },
    {
      id: "best-split",
      kicker: "Prediction 2 · How to Share Out the Fuel",
      question:
        "You may divide the fuel between the two stages as you like. Each tank weighs 10% of its own stage. Which division gives the highest final speed for a payload of 4 t out of 100 t?",
      setupPatch: { payload: 4, tankPercent: 10, splitPercent: 85, exhaust: 3, gravity: "off" },
      choices: [
        { id: "equal", text: "Equal halves, so that both stages do the same amount of work." },
        { id: "second", text: "Most of it in the second stage, which burns when the rocket is light." },
        { id: "first", text: "Most of it in the first stage, which has to push all the rest." },
      ],
      correctId: "first",
      explanation:
        "The speed gained in each burn depends on the ratio of the masses before and after it. The sum of the two gains is largest when both stages make the same ratio. The second stage then starts at 20 t, because 100 : 20 = 20 : 4, and the first stage has 80 of the 96 t. The final speed is 7.6 km/s, against 7.0 km/s for equal halves. This is why the first stage of a real rocket is so much larger than the others.",
    },
  ],

  notes: [
    {
      heading: "What Staging Changes",
      paragraphs: [
        "Without gravity, a burn that takes the rocket from mass m_a to mass m_b adds u_ex ln(m_a/m_b) to its speed. Fuel and tank enter this in different ways: burned fuel gives a push, while the empty tank only makes m_b larger.",
        "Dropping the empty tank makes the mass smaller before the next burn, so that the next ratio is larger. The gains of the stages add up.",
      ],
      equationLatex: "\\Delta v = u_{\\text{ex}}\\ln\\frac{m_a}{m_b} \\;+\\; u_{\\text{ex}}\\ln\\frac{m_a'}{m_b'}",
    },
    {
      heading: "Gravity Takes the Same From Both",
      paragraphs: [
        "In a vertical climb, gravity takes g times the burning time from the final speed. Both rockets burn the same fuel at the same rate, so both lose the same amount, 1.85 km/s with the settings of the notes. Staging helps as much as before.",
        "Air is left out, g is kept constant, and the burn rate is constant, with a thrust of 1.4 times the weight at launch. A real rocket turns sideways soon after launch, which makes the loss to gravity smaller.",
      ],
      equationLatex: "v_{\\text{end}} = \\sum_{\\text{stages}} u_{\\text{ex}}\\ln\\frac{m_a}{m_b} - g\\,t_{\\text{burn}}",
    },
  ],
});
