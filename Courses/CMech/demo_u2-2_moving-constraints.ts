import { defineLab, type Scene2DItem, type SketchLayer } from "../../src/studio/types";

type RheonomicParams = {
  curvature: number;
  liftSpeed: number;
  x0: number;
};

interface RheonomicState {
  t: number;
  x: number;
  vx: number;
  workReal: number;
  e0: number;
  h0: number;
  eTrace: Array<readonly [number, number]>;
  hTrace: Array<readonly [number, number]>;
  /** Size of N, and the part of mg − ṗ along the wire, with ṗ taken from the motion itself. */
  nTrace: Array<readonly [number, number]>;
  alongTrace: Array<readonly [number, number]>;
}

const MASS = 1;
const G = 2.0; // m/s², weak on purpose: the bead moves slowly enough to follow

function wireAcceleration(x: number, vx: number, k: number): number {
  return (-k * k * x * vx * vx - G * k * x) / (1 + k * k * x * x);
}

function labEnergy(x: number, vx: number, t: number, k: number, u: number): number {
  const vy = k * x * vx + u;
  const y = 0.5 * k * x * x + u * t;
  return 0.5 * MASS * (vx * vx + vy * vy) + MASS * G * y;
}

function jacobiIntegral(x: number, vx: number, k: number, u: number): number {
  return 0.5 * MASS * (1 + k * k * x * x) * vx * vx + 0.5 * MASS * G * k * x * x - 0.5 * MASS * u * u;
}

function normalReaction(x: number, vx: number, k: number): [number, number] {
  const ax = wireAcceleration(x, vx, k);
  const nx = MASS * ax;
  const ny = MASS * (G + k * vx * vx + k * x * ax);
  return [nx, ny];
}

/** Power of N on the bead, N·v with the bead's real velocity. */
function reactionPower(x: number, vx: number, k: number, u: number): number {
  const [nx, ny] = normalReaction(x, vx, k);
  return nx * vx + ny * (k * x * vx + u);
}

/** N·δr for a 1 m virtual step along the wire as it stands. */
function virtualWork(x: number, vx: number, k: number): number {
  const [nx, ny] = normalReaction(x, vx, k);
  const work = (nx + ny * k * x) / Math.hypot(1, k * x);
  return Math.abs(work) < 1e-9 ? 0 : work;
}

/** Component along the wire of mg − ṗ, with ṗ from the change of velocity between two moments. */
function alongWire(a: { x: number; vx: number }, b: { x: number; vx: number }, dt: number, k: number): number {
  const px = (MASS * (b.vx - a.vx)) / dt;
  const py = (MASS * k * (b.x * b.vx - a.x * a.vx)) / dt; // the steady lift adds nothing to the change
  const slope = k * 0.5 * (a.x + b.x);
  return (-px + (-MASS * G - py) * slope) / Math.hypot(1, slope);
}

const sizeOfN = (x: number, vx: number, k: number) => Math.hypot(...normalReaction(x, vx, k));

function buildHeroSketch(): ReadonlyArray<SketchLayer> {
  const wire0: Array<readonly [number, number]> = [];
  const wire1: Array<readonly [number, number]> = [];
  for (let x = -1.6; x <= 1.61; x += 0.08) {
    wire0.push([x, 0.45 * x * x - 0.3]);
    wire1.push([x, 0.45 * x * x + 0.35]);
  }
  const beadPath: Array<readonly [number, number]> = [];
  let x = 1.25;
  let vx = 0;
  const dt = 0.03;
  for (let i = 0; i < 95; i++) {
    const t = i * dt;
    beadPath.push([x, 0.45 * x * x - 0.3 + 0.24 * t]);
    const ax = wireAcceleration(x, vx, 0.9);
    vx += ax * dt;
    x += vx * dt;
  }
  return [
    { role: "secondary", points: wire0 },
    { role: "accent", points: wire1 },
    { role: "primary", points: beadPath },
  ];
}

export default defineLab<RheonomicParams, RheonomicState>({
  id: "virtual-work-rheonomic",
  kind: "exercise",
  unit: "Chapter 2 · Constraints, D'Alembert & Jacobi Integral",
  title: "Moving Constraints: Real Work vs. Jacobi Integral h",
  subtitle:
    "Slide a bead on a parabolic wire that is lifted at constant speed. Follow its mechanical energy E = T + V and its Jacobi integral h. Does either of them stay constant?",
  tags: ["D'Alembert's Principle", "Rheonomic Constraint", "Jacobi Integral h vs E"],
  sketch: buildHeroSketch,
  lenses: [
    { id: "energy", label: "Energy and h" },
    { id: "force", label: "Getting Rid of N" },
  ],
  defaultParams: {
    curvature: 0.9,
    liftSpeed: 0.35,
    x0: 1.2,
  },
  controls: [
    {
      kind: "slider",
      key: "liftSpeed",
      label: "Wire Upward Speed u_y",
      unit: "m/s",
      min: 0.0,
      max: 0.7,
      step: 0.05,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "curvature",
      label: "Wire Curvature κ",
      unit: "m⁻¹",
      min: 0.4,
      max: 1.5,
      step: 0.1,
      digits: 1,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "x0",
      label: "Release Position x₀",
      unit: "m",
      min: 0.4,
      max: 1.5,
      step: 0.1,
      digits: 1,
      resetsSimulation: true,
    },
  ],
  presets: [
    { label: "Moving Wire (u_y = 0.35, Real Work ≠ 0)", patch: { liftSpeed: 0.35, curvature: 0.9, x0: 1.2 } },
    { label: "Fixed Scleronomic Wire (u_y = 0, E = h)", patch: { liftSpeed: 0.0, curvature: 0.9, x0: 1.2 } },
  ],
  dt: 0.015,
  stepsPerFrame: 2,

  init(params) {
    const e0 = labEnergy(params.x0, 0, 0, params.curvature, params.liftSpeed);
    const h0 = jacobiIntegral(params.x0, 0, params.curvature, params.liftSpeed);
    return {
      t: 0,
      x: params.x0,
      vx: 0,
      workReal: 0,
      e0,
      h0,
      eTrace: [[0, e0]],
      hTrace: [[0, h0]],
      nTrace: [[0, sizeOfN(params.x0, 0, params.curvature)]],
      alongTrace: [],
    };
  },

  step(state, params, dt) {
    const k = params.curvature;
    const u = params.liftSpeed;

    const f = (sx: number, svx: number) => ({ dx: svx, dvx: wireAcceleration(sx, svx, k) });
    const k1 = f(state.x, state.vx);
    const k2 = f(state.x + 0.5 * dt * k1.dx, state.vx + 0.5 * dt * k1.dvx);
    const k3 = f(state.x + 0.5 * dt * k2.dx, state.vx + 0.5 * dt * k2.dvx);
    const k4 = f(state.x + dt * k3.dx, state.vx + dt * k3.dvx);

    const xNext = state.x + (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
    const vxNext = state.vx + (dt / 6) * (k1.dvx + 2 * k2.dvx + 2 * k3.dvx + k4.dvx);
    const tNext = state.t + dt;

    const workReal =
      state.workReal +
      0.5 * dt * (reactionPower(state.x, state.vx, k, u) + reactionPower(xNext, vxNext, k, u));

    const eNow = labEnergy(xNext, vxNext, tNext, k, u);
    const hNow = jacobiIntegral(xNext, vxNext, k, u);

    const eTrace =
      state.eTrace.length > 700
        ? [...state.eTrace.slice(state.eTrace.length - 700), [tNext, eNow] as const]
        : [...state.eTrace, [tNext, eNow] as const];
    const hTrace =
      state.hTrace.length > 700
        ? [...state.hTrace.slice(state.hTrace.length - 700), [tNext, hNow] as const]
        : [...state.hTrace, [tNext, hNow] as const];

    const nTrace = [...state.nTrace.slice(-700), [tNext, sizeOfN(xNext, vxNext, k)] as const];
    const alongTrace = [
      ...state.alongTrace.slice(-700),
      [tNext - 0.5 * dt, alongWire(state, { x: xNext, vx: vxNext }, dt, k)] as const,
    ];

    return {
      ...state,
      nTrace,
      alongTrace,
      t: tNext,
      x: xNext,
      vx: vxNext,
      workReal,
      eTrace,
      hTrace,
    };
  },

  data: {
    note: `m = ${MASS} kg, g = ${G} m/s^2; the wire is y = (curvature / 2) x^2 + (lift speed) t`,
    columns: ["t (s)", "x (m)", "vx (m/s)", "E = T + V (J)", "h (J)"],
    row: (s, q) => [s.t, s.x, s.vx, labEnergy(s.x, s.vx, s.t, q.curvature, q.liftSpeed), jacobiIntegral(s.x, s.vx, q.curvature, q.liftSpeed)],
  },

  views(state, params, lens) {
    const k = params.curvature;
    const u = params.liftSpeed;
    const yOffset = (u * state.t) % 1.8;

    const wirePts: Array<readonly [number, number]> = [];
    for (let wx = -1.8; wx <= 1.81; wx += 0.06) {
      wirePts.push([wx, 0.5 * k * wx * wx + yOffset]);
    }

    const bx = state.x;
    const by = 0.5 * k * bx * bx + yOffset;
    const [nx, ny] = normalReaction(bx, state.vx, k);

    const tNorm = Math.hypot(1, k * bx);
    const sign = state.vx >= 0 ? 1 : -1;
    const dxVirt = (0.55 * sign) / tNorm;
    const dyVirt = (0.55 * sign * k * bx) / tNorm;
    const vy = k * bx * state.vx + u;

    const items: Scene2DItem[] = [
      { type: "curve", points: wirePts, tone: "muted", emphasis: "strong" },
      { type: "vector", from: [bx, by], to: [bx + 0.22 * nx, by + 0.22 * ny], tone: "potential", label: "N" },
      {
        type: "vector",
        from: [bx, by],
        to: [bx + dxVirt, by + dyVirt],
        tone: "primary",
        style: "dashed",
        label: "δr",
      },
    ];

    if (lens === "force") {
      const scale = 0.22;
      const tip = (fx: number, fy: number) => [bx + scale * fx, by + scale * fy] as const;
      items.push(
        { type: "vector", from: [bx, by], to: tip(0, -MASS * G), tone: "force", label: "mg" },
        // −ṗ = −(mg + N), so that the three arrows add up to zero
        { type: "vector", from: [bx, by], to: tip(-nx, MASS * G - ny), tone: "secondary", label: "−ṗ" },
      );
    } else if (Math.hypot(state.vx, vy) > 0.05) {
      items.push({
        type: "vector",
        from: [bx, by],
        to: [bx + state.vx * 0.34, by + vy * 0.34],
        tone: "force",
        label: "dr",
      });
    }
    items.push({ type: "body", at: [bx, by], tone: "neutral", size: "md" });

    const tMax = Math.max(8, state.t + 0.5);
    if (lens === "force") {
      // Largest at the bottom, where the speed is v² = gκx₀²
      const top = MASS * G * (1 + (k * params.x0) ** 2);
      return [
        {
          kind: "scene2d",
          id: "wire-forces",
          title: "Three Arrows That Add Up to Zero: mg + N − ṗ = 0",
          caption: "Only N is perpendicular to δr at every moment. Bead 1 kg, with g = 2 m/s² to slow the motion",
          domain: { x: [-2.0, 2.0], y: [-0.6, 3.6] },
          axisLabels: { x: "x (m)", y: "y (m)" },
          items,
        },
        {
          kind: "plot2d",
          id: "force-against-time",
          title: "The Force That Changes, and the Equation That Does Not Need It",
          caption: "“Along δr” is the part of mg − ṗ along the wire, with ṗ taken from the motion: zero at every moment, and free of N",
          domain: { x: [Math.max(0, tMax - 10), tMax], y: [-0.25 * top, 1.12 * top] },
          axisLabels: { x: "t (s)", y: "Force (N)" },
          series: [
            { label: "N", points: state.nTrace, tone: "potential" },
            { label: "Along δr", points: state.alongTrace, tone: "primary" },
          ],
          horizontalRules: [{ y: MASS * G, tone: "force", style: "dashed", label: "mg" }],
        },
      ];
    }
    const allVals = [...state.eTrace.map((p) => p[1]), ...state.hTrace.map((p) => p[1])];
    const yMin = Math.min(-0.5, ...allVals) - 0.4;
    const yMax = Math.max(3.5, ...allVals) + 0.5;

    return [
      {
        kind: "scene2d",
        id: "wire-space",
        title: "Moving Parabolic Track y(x,t) = ½κx² + u_y t",
        caption: "N ⊥ δr (frozen t), whereas dr tilts upward by u_y dt. Bead 1 kg, with g = 2 m/s² to slow the motion",
        domain: { x: [-2.0, 2.0], y: [-0.4, 3.6] },
        axisLabels: { x: "x (m)", y: "y (m)" },
        items,
      },
      {
        kind: "plot2d",
        id: "energy-vs-jacobi",
        title: "Lab Energy E(t) vs. Conserved Jacobi Integral h",
        caption: "E(t) climbs via motor work; h stays strictly flat",
        domain: { x: [Math.max(0, tMax - 10), tMax], y: [yMin, yMax] },
        axisLabels: { x: "t (s)", y: "Energy (J)" },
        series: [
          { label: "Lab E = T + V", points: state.eTrace, tone: "force" },
          { label: "Jacobi h", points: state.hTrace, tone: "potential" },
        ],
      },
    ];
  },

  meters(state, params) {
    const eNow = labEnergy(state.x, state.vx, state.t, params.curvature, params.liftSpeed);
    const hNow = jacobiIntegral(state.x, state.vx, params.curvature, params.liftSpeed);
    const hDrift = Math.abs(hNow - state.h0);

    return [
      { id: "vwork", label: "Virtual Work N·δr", value: virtualWork(state.x, state.vx, params.curvature).toFixed(3), unit: "J", tone: "ok" },
      {
        id: "rwork",
        label: "Real Work ∫N·dr",
        value: state.workReal.toFixed(2),
        unit: "J",
        tone: params.liftSpeed > 0 ? "warn" : "ok",
      },
      { id: "size-n", label: "Size of N", value: sizeOfN(state.x, state.vx, params.curvature).toFixed(2), unit: "N" },
      { id: "elab", label: "Lab Energy E = T+V", value: eNow.toFixed(2), unit: "J" },
      {
        id: "jacobi",
        label: "Jacobi Integral h",
        value: hNow.toFixed(3),
        unit: "J",
        tone: hDrift < 1e-3 ? "ok" : "warn",
      },
    ];
  },

  challenges: [
    {
      id: "rheonomic-work-trap",
      kicker: "Prediction Gate · Virtual vs. Real Work",
      question:
        "The frictionless parabolic wire is driven upward at constant speed u_y = 0.35 m/s while the bead oscillates. Which statement about the normal constraint force N is physically true?",
      mathLatex:
        "\\mathrm{d}\\mathbf{r} = \\frac{\\partial\\mathbf{r}}{\\partial q}\\,\\mathrm{d}q + \\frac{\\partial\\mathbf{r}}{\\partial t}\\,\\mathrm{d}t = \\delta\\mathbf{r}_{\\text{tangent}} + u_y\\,\\mathrm{d}t\\,\\hat{\\mathbf{j}}",
      setupPatch: { liftSpeed: 0.35, curvature: 0.9, x0: 1.2 },
      choices: [
        {
          id: "both-zero",
          text: "N does no real work and no virtual work, because the wire is frictionless.",
        },
        {
          id: "dalembert-fails",
          text: "N does virtual work too, so D'Alembert's principle fails while the wire moves.",
        },
        {
          id: "virtual-zero-real-nonzero",
          text: "N does real work on the rising bead, but its virtual work is zero all the same.",
        },
      ],
      correctId: "virtual-zero-real-nonzero",
      explanation:
        "Virtual displacements δr freeze time (δt = 0), keeping δr strictly tangent to the instantaneous wire where N ⊥ δr. Real displacements dr include u_y dt ĵ, so the elevator motor does real positive work ∫N·dr = ΔE_lab without violating D'Alembert's principle!",
    },
    {
      id: "does-n-vanish",
      kicker: "Prediction 2 · The Force That Drops Out",
      question:
        "Hold the wire still (u_y = 0) and let the bead swing. D'Alembert's principle gives its motion without N ever appearing. What does N itself do meanwhile?",
      mathLatex: "(m\\mathbf{g} - \\dot{\\mathbf{p}})\\cdot\\delta\\mathbf{r} = 0",
      setupPatch: { liftSpeed: 0, curvature: 0.9, x0: 1.2 },
      choices: [
        { id: "changes", text: "It changes all the time, and at the bottom of the wire it is larger than mg." },
        { id: "zero", text: "It is zero, because a force that does no work cannot affect the motion." },
        { id: "weight", text: "It stays equal to mg, because the wire has to carry the bead's weight." },
      ],
      correctId: "changes",
      explanation:
        "Choose the view “Getting Rid of N”. The force rises from 1.4 N at the ends to 4.3 N at the bottom, more than twice the weight of 2 N, because there it must also bend the path of the bead upward. What vanishes is its virtual work, not the force. Without N the bead would simply fall.",
    },
  ],

  notes: [
    {
      heading: "The Motion Without N",
      paragraphs: [
        "Newton's law for the bead has two unknowns, the motion and N. N is not given in advance: it is whatever force keeps the bead on the wire, and it changes all the time. D'Alembert's step is to look only along δr. There N has no part, and one equation for x(t) is left.",
        "Once x(t) is known, N follows from N = ṗ − mg. The view “Getting Rid of N” shows both: a force that rises and falls, and an equation that never mentions it. Lagrange's method does the same for any number of constraints at once.",
      ],
      equationLatex:
        "(m\\mathbf{g} - \\dot{\\mathbf{p}})\\cdot\\delta\\mathbf{r} = 0 \\quad\\Longrightarrow\\quad (1 + \\kappa^2x^2)\\,\\ddot{x} + \\kappa^2x\\,\\dot{x}^2 + g\\kappa x = 0",
    },
    {
      heading: "Why D'Alembert Freezes Time (δt = 0)",
      paragraphs: [
        "On a moving (rheonomic) surface f(r, t) = 0, an actual displacement dr during dt must step from the old surface at t to the shifted surface at t + dt, picking up a component parallel to N. Virtual displacements compare neighbouring configurations on the SAME frozen surface at instant t, ensuring N · δr = 0 for every frictionless constraint.",
      ],
      equationLatex:
        "\\mathbf{N}\\cdot\\delta\\mathbf{r} = 0 \\quad (\\delta t = 0), \\qquad \\mathbf{N}\\cdot\\mathrm{d}\\mathbf{r} = N_y u_y\\,\\mathrm{d}t \\neq 0",
    },
    {
      heading: "Jacobi Integral h vs. Mechanical Energy E",
      paragraphs: [
        "In the co-moving elevator frame (an inertial frame!), energy is strictly conserved. Back in the lab frame, the Lagrangian contains time only through the term -m g u_y t. That term depends on time alone, so it changes no equation of motion and can be dropped. What is left has no explicit time dependence, and its Jacobi integral h is the constant plotted here.",
        "Keep the term, and the h you compute grows at the constant rate m g u_y instead: h depends on which equivalent Lagrangian you choose. The lab energy E = T + V does not, and it climbs at the rate N_y u_y as the motor lifts the bead.",
      ],
    },
  ],
});
