import { defineLab, type Scene2DItem, type SketchLayer } from "../../src/studio/types";

type DisplacementParams = {
  system: string;
  constraintSpeed: number;
  deltaQ: number;
  deltaT: number;
};

interface DisplacementState {
  t: number;
  q: number;
  qd: number;
}

const MASS = 1;
const G = 1.0; // m/s², weak on purpose: the bead moves slowly enough to follow
const ALPHA = 0.48; // ~27.5 deg incline

interface GeometrySnapshot {
  posNow: [number, number];
  posLaterFull: [number, number];
  tangent: [number, number];
  normal: [number, number];
  dqVec: [number, number];
  dtVec: [number, number];
  drVec: [number, number];
  virtualVec: [number, number];
  constraintForce: [number, number];
  wireNow: Array<readonly [number, number]>;
  wireLater: Array<readonly [number, number]>;
}

function computeGeometry(state: DisplacementState, params: DisplacementParams): GeometrySnapshot {
  const dt = params.deltaT;
  const dqVirtual = params.deltaQ;

  if (params.system === "rod") {
    const omega = params.constraintSpeed;
    const phi = omega * state.t;
    const phiNext = omega * (state.t + dt);
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    const c1 = Math.cos(phiNext);
    const s1 = Math.sin(phiNext);

    const rNow = state.q;
    const dqReal = state.qd * dt;

    const tangent: [number, number] = [c, s];
    const normal: [number, number] = [-s, c];

    const posNow: [number, number] = [rNow * c, rNow * s];
    // Slide along today's rod, then be carried round with it: ends exactly on the rod at t + Δt
    const dqVec: [number, number] = [dqReal * c, dqReal * s];
    const dtVec: [number, number] = [(rNow + dqReal) * (c1 - c), (rNow + dqReal) * (s1 - s)];
    const drVec: [number, number] = [dqVec[0] + dtVec[0], dqVec[1] + dtVec[1]];
    const virtualVec: [number, number] = [dqVirtual * c, dqVirtual * s];

    // Horizontal rod: the only sideways force on the bead is the one giving the acceleration 2ωṙ
    const nMag = 2 * MASS * state.qd * omega;
    const constraintForce: [number, number] = [normal[0] * nMag, normal[1] * nMag];

    return {
      posNow,
      posLaterFull: [posNow[0] + drVec[0], posNow[1] + drVec[1]],
      tangent,
      normal,
      dqVec,
      dtVec,
      drVec,
      virtualVec,
      constraintForce,
      wireNow: [
        [-0.3 * c, -0.3 * s],
        [2.7 * c, 2.7 * s],
      ],
      wireLater: [
        [-0.3 * c1, -0.3 * s1],
        [2.7 * c1, 2.7 * s1],
      ],
    };
  }

  const u = params.constraintSpeed;
  const c = Math.cos(ALPHA);
  const s = Math.sin(ALPHA);
  const yBase = -0.3 + u * state.t;
  const yBaseNext = yBase + u * dt;

  const tangent: [number, number] = [c, -s];
  const normal: [number, number] = [s, c];
  const posNow: [number, number] = [state.q * c - 1.1, yBase + 1.0 - state.q * s];

  const dqReal = state.qd * dt;
  const dqVec: [number, number] = [dqReal * c, -dqReal * s];
  const dtVec: [number, number] = [0, u * dt];
  const drVec: [number, number] = [dqVec[0] + dtVec[0], dqVec[1] + dtVec[1]];
  const virtualVec: [number, number] = [dqVirtual * c, -dqVirtual * s];

  // The lift is steady, so it adds nothing to N
  const nMag = MASS * G * c;
  const constraintForce: [number, number] = [normal[0] * nMag, normal[1] * nMag];

  return {
    posNow,
    posLaterFull: [posNow[0] + drVec[0], posNow[1] + drVec[1]],
    tangent,
    normal,
    dqVec,
    dtVec,
    drVec,
    virtualVec,
    constraintForce,
    wireNow: [
      [-1.1 - 0.3 * c, yBase + 1.0 + 0.3 * s],
      [-1.1 + 2.5 * c, yBase + 1.0 - 2.5 * s],
    ],
    wireLater: [
      [-1.1 - 0.3 * c, yBaseNext + 1.0 + 0.3 * s],
      [-1.1 + 2.5 * c, yBaseNext + 1.0 - 2.5 * s],
    ],
  };
}

/** Length of the N arrow, in metres on the figure per newton. */
const forceScale = (system: string) => (system === "rod" ? 0.35 : 1);

function startState(system: string): DisplacementState {
  return system === "rod" ? { t: 0.35, q: 1.05, qd: 0.9 } : { t: 0.2, q: 0.95, qd: 1.1 };
}

const dot = (a: readonly [number, number], b: readonly [number, number]) => a[0] * b[0] + a[1] * b[1];
/** Rounding error in a zero must not show up as "-0.0000". */
const clean = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v);

function buildHeroSketch(): ReadonlyArray<SketchLayer> {
  return [
    {
      role: "secondary",
      points: [
        [-1.4, 0.9],
        [1.5, -0.55],
      ],
    },
    {
      role: "accent",
      points: [
        [-1.4, 1.45],
        [1.5, 0.0],
      ],
    },
    {
      role: "primary",
      points: [
        [-0.4, 0.4],
        [0.45, -0.025],
        [0.45, 0.525],
        [-0.4, 0.4],
      ],
    },
  ];
}

export default defineLab<DisplacementParams, DisplacementState>({
  id: "virtual-vs-small-displacement",
  kind: "demo",
  unit: "Unit 2.1–2.2 · Virtual Work & D'Alembert's Principle",
  title: "Virtual Displacement δr vs. Small Real Displacement dr",
  subtitle:
    "A geometric vector microscope showing why δr freezes the clock (δt = 0) while a small actual displacement dr steps onto the shifted constraint at t + Δt.",
  tags: ["Guided Demo", "δr vs dr Triangle", "Frozen-Time Geometry"],
  sketch: buildHeroSketch,

  steps: [
    {
      id: "fixed-wire",
      title: "Fixed Wire: Why Students Confuse δr and dr",
      prose:
        "When the wire is bolted still (speed u = 0), the dashed wire at t + Δt sits right on top of the wire at t. Both the virtual nudge δr and the real step dr point along the exact same tangent, so both are perpendicular to the normal force N.",
      equationLatex:
        "\\frac{\\partial\\mathbf{r}}{\\partial t} = 0 \\implies \\mathrm{d}\\mathbf{r} = \\frac{\\partial\\mathbf{r}}{\\partial q}\\,\\mathrm{d}q \\parallel \\delta\\mathbf{r}",
      patch: { system: "elevator", constraintSpeed: 0.0, deltaQ: 0.75, deltaT: 0.45 },
      pauseOnEnter: true,
    },
    {
      id: "freeze-clock",
      title: "Moving Wire, Clock Frozen: What δr Actually Means",
      prose:
        "Now let the elevator lift the wire (u = 0.75 m/s), but set Δt = 0. A virtual displacement δr asks a purely geometric question at ONE frozen photograph t: 'Which direction can I nudge the bead along the wire as it stands right now?' Notice the right-angle square: N · δr = 0 still holds!",
      equationLatex:
        "\\delta t = 0 \\implies \\delta\\mathbf{r} = \\frac{\\partial\\mathbf{r}}{\\partial q}\\,\\delta q \\perp \\mathbf{N}",
      patch: { system: "elevator", constraintSpeed: 0.75, deltaQ: 0.85, deltaT: 0.0 },
      pauseOnEnter: true,
    },
    {
      id: "vector-triangle",
      title: "Unfreeze Δt > 0: The Two-Part Triangle of dr",
      prose:
        "Now turn on Δt = 0.50 s! Over a real time interval Δt, the bead cannot stay on the solid wire—it must land on the dashed wire at t + Δt. So the real displacement dr splits into a triangle: sliding along today's wire (∂r/∂q)dq PLUS being lifted with the wire (∂r/∂t)dt!",
      equationLatex:
        "\\mathrm{d}\\mathbf{r} = \\underbrace{\\frac{\\partial\\mathbf{r}}{\\partial q}\\,\\mathrm{d}q}_{\\parallel\\text{ wire}} + \\underbrace{\\frac{\\partial\\mathbf{r}}{\\partial t}\\,\\mathrm{d}t}_{\\text{wire motion}}",
      patch: { system: "elevator", constraintSpeed: 0.75, deltaQ: 0.8, deltaT: 0.5 },
      pauseOnEnter: true,
    },
    {
      id: "rotating-rod",
      title: "Rotating Rod (φ = ωt) & Why D'Alembert Needs δr",
      prose:
        "Switch to a horizontal rod spinning at ω. Again δr points purely radially (N · δr = 0, eliminating the unknown normal reaction from Lagrange's equations!), whereas real dr tilts sideways across the angle onto the dashed rod at t + Δt, allowing the motor's normal force to do real work N · dr > 0.",
      equationLatex:
        "\\mathbf{N}\\cdot\\delta\\mathbf{r} = 0,\\qquad \\mathbf{N}\\cdot\\mathrm{d}\\mathbf{r} = \\mathbf{N}\\cdot\\frac{\\partial\\mathbf{r}}{\\partial t}\\,\\mathrm{d}t \\neq 0",
      patch: { system: "rod", constraintSpeed: 0.85, deltaQ: 0.8, deltaT: 0.45 },
      pauseOnEnter: true,
    },
  ],

  defaultParams: {
    system: "elevator",
    constraintSpeed: 0.0,
    deltaQ: 0.75,
    deltaT: 0.45,
  },

  controls: [
    {
      kind: "segmented",
      key: "system",
      label: "Constraint Mechanism",
      options: [
        { value: "elevator", label: "Rising Incline Y₀ + ut" },
        { value: "rod", label: "Rotating Rod φ = ωt" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "constraintSpeed",
      label: "Constraint Speed (u or ω)",
      min: 0.0,
      max: 1.1,
      step: 0.05,
      digits: 2,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "deltaT",
      label: "Finite Time Slice Δt (for dr)",
      unit: "s",
      min: 0.0,
      max: 0.7,
      step: 0.05,
      digits: 2,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "deltaQ",
      label: "Virtual Nudge δq (at δt = 0)",
      unit: "m",
      min: -1.0,
      max: 1.0,
      step: 0.05,
      digits: 2,
      resetsSimulation: false,
    },
  ],

  dt: 0.006,
  stepsPerFrame: 1,

  init(params) {
    return startState(params.system);
  },

  step(state, params, dt) {
    if (params.system === "rod") {
      const omega = params.constraintSpeed;
      const qdd = omega * omega * state.q;
      const qd = state.qd + qdd * dt;
      const q = state.q + qd * dt;
      // End of the rod: play the same motion again
      return q > 2.15 ? startState("rod") : { t: state.t + dt, q, qd };
    }

    const qdd = G * Math.sin(ALPHA);
    const qd = state.qd + qdd * dt;
    const q = state.q + qd * dt;
    return q > 2.05 ? startState(params.system) : { t: state.t + dt, q, qd };
  },

  views(state, params) {
    const g = computeGeometry(state, params);
    const nScale = forceScale(params.system);
    const items: Scene2DItem[] = [];

    if (params.deltaT > 0.001 && params.constraintSpeed > 0.001) {
      items.push({
        type: "curve",
        points: g.wireLater,
        tone: "secondary",
        style: "dashed",
        label: "wire at t + Δt",
      });
    }

    items.push({
      type: "curve",
      points: g.wireNow,
      tone: "neutral",
      emphasis: "strong",
      label: "wire at t",
    });

    if (params.system === "rod") {
      items.push({ type: "body", at: [0, 0], tone: "neutral", size: "sm" });
    }

    if (Math.abs(params.deltaQ) > 0.05) {
      const sign = params.deltaQ >= 0 ? 1 : -1;
      items.push({
        type: "rightAngle",
        at: g.posNow,
        dirA: [g.tangent[0] * sign, g.tangent[1] * sign],
        dirB: g.normal,
        tone: "potential",
      });
    }

    items.push({
      type: "vector",
      from: g.posNow,
      to: [g.posNow[0] + nScale * g.constraintForce[0], g.posNow[1] + nScale * g.constraintForce[1]],
      tone: "potential",
      label: "N",
    });

    if (params.deltaT > 0.001) {
      const mid: [number, number] = [g.posNow[0] + g.dqVec[0], g.posNow[1] + g.dqVec[1]];
      items.push({
        type: "vector",
        from: g.posNow,
        to: mid,
        tone: "muted",
        style: "dashed",
        label: "(∂r/∂q)dq",
      });
      if (params.constraintSpeed > 0.001) {
        items.push({
          type: "vector",
          from: mid,
          to: g.posLaterFull,
          tone: "secondary",
          style: "dashed",
          label: "(∂r/∂t)dt",
        });
      }
      items.push({
        type: "vector",
        from: g.posNow,
        to: g.posLaterFull,
        tone: "force",
        label: "dr",
      });
      items.push({ type: "body", at: g.posLaterFull, tone: "force", size: "sm" });
    }

    if (Math.abs(params.deltaQ) > 0.02) {
      items.push({
        type: "vector",
        from: g.posNow,
        to: [g.posNow[0] + g.virtualVec[0], g.posNow[1] + g.virtualVec[1]],
        tone: "primary",
        label: "δr (δt=0)",
      });
    }

    items.push({ type: "body", at: g.posNow, tone: "neutral", size: "lg" });

    const vWork = clean(dot(g.constraintForce, g.virtualVec));
    const rWork = clean(dot(g.constraintForce, g.drVec));
    const drLen = Math.hypot(g.drVec[0], g.drVec[1]);
    const angleDeg =
      drLen > 1e-5
        ? (Math.acos(
            Math.max(
              -1,
              Math.min(1, (g.drVec[0] * g.tangent[0] + g.drVec[1] * g.tangent[1]) / drLen),
            ),
          ) *
            180) /
          Math.PI
        : 0;

    return [
      {
        kind: "scene2d",
        id: "microscope",
        title: "Geometric Microscope: Wire at t (solid) vs. Wire at t + Δt (dashed)",
        caption:
          params.system === "rod"
            ? "Horizontal rod, 1 kg bead: N = 2mωṙ. Change Δt and δq while paused, or press Run"
            : "1 kg bead, with g = 1 m/s² to slow the motion: N = mg cos α. Change Δt and δq while paused, or press Run",
        domain:
          params.system === "rod"
            ? { x: [-0.6, 2.7], y: [-0.5, 2.5] }
            : { x: [-1.5, 1.7], y: [-0.6, 2.3] },
        axisLabels: { x: "x (m)", y: "y (m)" },
        items,
      },
      {
        kind: "bars",
        id: "work-comparison",
        title: "Dot-Product Audit: Virtual Work N·δr vs. Real Work N·dr",
        caption: "Why ideal constraint forces drop out of D'Alembert's equation",
        range: params.system === "rod" ? [-4, 4] : [-0.75, 0.75],
        unit: "J",
        bars: [
          {
            label: "Virtual Work   N · δr   (frozen clock δt = 0)",
            value: vWork,
            detail: "Strictly orthogonal to N for every smooth wire or rod (0.0° off tangent).",
            tone: "primary",
          },
          {
            label: "Real Work      N · dr   (over time slice Δt)",
            value: rWork,
            detail: `dr tilts ${angleDeg.toFixed(1)}° off the frozen wire as the moving support carries the bead.`,
            tone: "force",
          },
        ],
      },
    ];
  },

  meters(state, params) {
    const g = computeGeometry(state, params);
    const rWork = clean(dot(g.constraintForce, g.drVec));
    const drLen = Math.hypot(g.drVec[0], g.drVec[1]);
    const tiltDeg =
      drLen > 1e-5
        ? (Math.acos(
            Math.max(-1, Math.min(1, (g.drVec[0] * g.tangent[0] + g.drVec[1] * g.tangent[1]) / drLen)),
          ) *
            180) /
          Math.PI
        : 0;

    return [
      { id: "n-dot-dr-virt", label: "Virtual Work N·δr", value: clean(dot(g.constraintForce, g.virtualVec)).toFixed(4), unit: "J", tone: "ok" },
      {
        id: "n-dot-dr-real",
        label: "Real Work N·dr",
        value: rWork.toFixed(3),
        unit: "J",
        tone: Math.abs(rWork) < 1e-4 ? "ok" : "warn",
      },
      { id: "tilt", label: "Angle(dr, frozen wire)", value: tiltDeg.toFixed(1), unit: "°" },
      {
        id: "regime",
        label: "Constraint Type",
        value: params.constraintSpeed === 0 ? "Scleronomic" : "Rheonomic",
      },
    ];
  },

  challenges: [
    {
      id: "why-not-dr-in-dalembert",
      kicker: "Concept Check · Why D'Alembert Cannot Use dr",
      question:
        "Suppose someone tried to eliminate the unknown normal force N on a moving wire by dotting Newton's second law (F^(a) + N - ṗ = 0) with the small real displacement dr instead of the virtual displacement δr. What goes wrong?",
      mathLatex:
        "(\\mathbf{F}^{(a)} - \\dot{\\mathbf{p}})\\cdot\\mathrm{d}\\mathbf{r} + \\mathbf{N}\\cdot\\mathrm{d}\\mathbf{r} = 0",
      setupPatch: { system: "elevator", constraintSpeed: 0.75, deltaQ: 0.8, deltaT: 0.5 },
      choices: [
        {
          id: "n-survives",
          text: "Because dr contains (∂r/∂t)dt, N · dr ≠ 0 — so the unknown reaction force N refuses to drop out of the equation!",
        },
        {
          id: "same-limit",
          text: "Nothing goes wrong once we take the infinitesimal limit dt → 0, because (∂r/∂t)dt becomes negligible compared to (∂r/∂q)dq.",
        },
        {
          id: "only-curved",
          text: "It fails only on curved wires; on a straight moving incline N · dr always vanishes.",
        },
      ],
      correctId: "n-survives",
      explanation:
        "Both (∂r/∂q)dq = (∂r/∂q)q̇ dt and (∂r/∂t)dt are FIRST order in dt! Sending dt → 0 does not make their angle vanish—dividing by dt gives the finite power N · v = N · (∂r/∂t) ≠ 0. Only freezing time (δt = 0) kills the ∂r/∂t term so N drops out cleanly.",
    },
  ],

  notes: [
    {
      heading: "The Single Equation Behind the Entire Picture",
      paragraphs: [
        "When holonomic constraints depend explicitly on time, position is a function r(q₁, …, qₙ, t). Applying the multivariable chain rule separates any actual infinitesimal displacement dr into two distinct geometric pieces:",
      ],
      equationLatex:
        "\\mathrm{d}\\mathbf{r} = \\sum_{j=1}^{n} \\frac{\\partial\\mathbf{r}}{\\partial q_j}\\,\\mathrm{d}q_j + \\frac{\\partial\\mathbf{r}}{\\partial t}\\,\\mathrm{d}t, \\qquad \\delta\\mathbf{r} \\equiv \\sum_{j=1}^{n} \\frac{\\partial\\mathbf{r}}{\\partial q_j}\\,\\delta q_j \\quad (\\delta t = 0)",
    },
  ],
});
