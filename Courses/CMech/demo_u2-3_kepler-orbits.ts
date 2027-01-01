import {
  stepSeparable2D,
  type IntegratorKind,
  type PhasePoint2D,
} from "../../src/physics/integrators";
import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type KeplerParams = {
  eccentricity: number;
  beta: number;
  integrator: string;
  dtScale: number;
};

interface KeplerState {
  t: number;
  point: PhasePoint2D;
  e0: number;
  l0: number;
  trail: Array<readonly [number, number]>;
  phaseTrail: Array<readonly [number, number]>;
  steps: number;
}

const MASS = 1;
const K_GRAV = 1;
const OPEN_VIEW = 5; // an open orbit is followed from this distance in to this distance out

/** Closest approach. Up to e = 0.75 the orbit has a = 1; beyond that it keeps the same perihelion and opens out. */
const perihelion = (e: number) => Math.max(1 - e, 0.25);

/** Farthest distance, or the edge of the view for an orbit that never turns back. */
const farthest = (e: number) => (e < 1 ? (perihelion(e) * (1 + e)) / (1 - e) : OPEN_VIEW);

/** Half the width of the picture of the orbit. */
const halfWidth = (e: number) => Math.max(2.2, 1.08 * farthest(e));

function potential(r: number, beta: number): number {
  return -K_GRAV / r + beta / (r * r);
}

function effectivePotential(r: number, l: number, beta: number): number {
  return potential(r, beta) + (l * l) / (2 * MASS * r * r);
}

function centralForce(x: number, y: number, beta: number): [number, number] {
  const r2 = x * x + y * y;
  const r = Math.max(0.08, Math.sqrt(r2));
  const fMag = -K_GRAV / (r * r) + (2 * beta) / (r * r * r);
  return [(fMag * x) / r, (fMag * y) / r];
}

function totalEnergy(pt: PhasePoint2D, beta: number): number {
  const r = Math.max(0.08, Math.hypot(pt.x, pt.y));
  const kin = (pt.px * pt.px + pt.py * pt.py) / (2 * MASS);
  return kin + potential(r, beta);
}

function angularMomentum(pt: PhasePoint2D): number {
  return pt.x * pt.py - pt.y * pt.px;
}

function buildHeroSketch(): ReadonlyArray<SketchLayer> {
  const rosette: Array<readonly [number, number]> = [];
  const unperturbed: Array<readonly [number, number]> = [];
  const gamma = 1.12;
  const e = 0.52;
  for (let i = 0; i <= 260; i++) {
    const th = (i / 260) * Math.PI * 3.7;
    const rRos = 1 / (1 + e * Math.cos(gamma * th));
    rosette.push([rRos * Math.cos(th), rRos * Math.sin(th)]);
    if (th <= Math.PI * 2.02) {
      const rKep = 1 / (1 + e * Math.cos(th));
      unperturbed.push([rKep * Math.cos(th), rKep * Math.sin(th)]);
    }
  }
  return [
    { role: "primary", points: rosette },
    { role: "accent", points: unperturbed },
  ];
}

export default defineLab<KeplerParams, KeplerState>({
  id: "kepler-formalisms",
  kind: "exercise",
  unit: "Chapters 2–3 · Central Force & Formalisms",
  title: "Kepler Orbits, Precession & Integrator Audit",
  subtitle:
    "See one orbit as forces, as motion in an effective potential and as a path in phase space. Make it precess, open it into an escape or a flyby, and test the integrator.",
  tags: ["Effective Potential", "Perihelion Precession", "Symplectic Verlet vs Euler"],
  sketch: buildHeroSketch,
  lenses: [
    { id: "lagrangian", label: "Lagrangian · V_eff(r)" },
    { id: "hamiltonian", label: "Hamiltonian · (r, p_r)" },
    { id: "newtonian", label: "Newtonian · Force & Velocity" },
  ],
  defaultParams: {
    eccentricity: 0.5,
    beta: 0.0,
    integrator: "verlet",
    dtScale: 1.0,
  },
  controls: [
    {
      kind: "segmented",
      key: "integrator",
      label: "Time Integrator",
      options: [
        { value: "verlet", label: "Velocity Verlet" },
        { value: "rk4", label: "RK4" },
        { value: "euler", label: "Forward Euler" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "eccentricity",
      label: "Eccentricity e",
      min: 0.0,
      max: 1.5,
      step: 0.05,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "beta",
      label: "1/r² Perturbation β",
      min: -0.12,
      max: 0.16,
      step: 0.02,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "dtScale",
      label: "Step Multiplier",
      unit: "×",
      min: 0.5,
      max: 3.0,
      step: 0.25,
      digits: 2,
      resetsSimulation: false,
    },
  ],
  presets: [
    { label: "Closed Kepler Ellipse (β = 0)", patch: { eccentricity: 0.55, beta: 0, integrator: "verlet" } },
    { label: "Repulsive Regression (β = +0.10)", patch: { eccentricity: 0.5, beta: 0.1, integrator: "verlet" } },
    { label: "Perihelion Advance (β = -0.08)", patch: { eccentricity: 0.5, beta: -0.08, integrator: "verlet" } },
    { label: "Escape: Parabola (e = 1, E = 0)", patch: { eccentricity: 1, beta: 0, integrator: "verlet", dtScale: 1 } },
    { label: "Flyby: Hyperbola (e = 1.3, E > 0)", patch: { eccentricity: 1.3, beta: 0, integrator: "verlet", dtScale: 1 } },
    { label: "Euler Spiral Failure", patch: { eccentricity: 0.4, beta: 0, integrator: "euler", dtScale: 3 } },
  ],
  dt: 0.006,
  stepsPerFrame: 8,

  init(params) {
    const e = params.eccentricity;
    const rp = perihelion(e);
    const latus = rp * (1 + e); // 1 - e² as long as e ≤ 0.75
    // β/r² adds 2mβ to l² in the radial equation. Choosing l² + 2mβ = mk × latus makes the orbit
    // r = latus / (1 + e cos γθ) for every β: its turning points stay where they are, and only γ changes.
    const l = Math.sqrt(MASS * K_GRAV * latus - 2 * MASS * params.beta);
    let point: PhasePoint2D = { x: rp, y: 0, px: 0, py: l / rp };
    if (e >= 1) {
      // An orbit that never turns back: begin far out, on the way in
      const r = 0.96 * OPEN_VIEW;
      const gamma = Math.sqrt(1 + (2 * MASS * params.beta) / (l * l));
      const angle = -Math.acos((latus / r - 1) / e) / gamma;
      const energy = (K_GRAV * (e * e - 1)) / (2 * latus);
      const pr = -Math.sqrt(2 * MASS * (energy - effectivePotential(r, l, params.beta)));
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      point = { x: r * c, y: r * s, px: pr * c - (l / r) * s, py: pr * s + (l / r) * c };
    }
    const rStart = Math.hypot(point.x, point.y);
    return {
      t: 0,
      point,
      e0: totalEnergy(point, params.beta),
      l0: angularMomentum(point),
      trail: [[point.x, point.y]],
      phaseTrail: [[rStart, (point.x * point.px + point.y * point.py) / rStart]],
      steps: 0,
    };
  },

  step(state, params, baseDt) {
    // An open orbit has left the view for good: stop there
    const outward = state.point.x * state.point.px + state.point.y * state.point.py > 0;
    if (params.eccentricity >= 1 && outward && Math.hypot(state.point.x, state.point.y) >= OPEN_VIEW) return state;
    const dt = baseDt * params.dtScale;
    const kind = params.integrator as IntegratorKind;
    const nextPt = stepSeparable2D(
      state.point,
      dt,
      MASS,
      (x, y) => centralForce(x, y, params.beta),
      kind,
    );
    const r = Math.hypot(nextPt.x, nextPt.y);
    const pr = (nextPt.x * nextPt.px + nextPt.y * nextPt.py) / Math.max(1e-6, r);

    // A large orbit takes longer: keep fewer points of it, so that the trail still holds more than one turn
    const steps = state.steps + 1;
    const every = params.eccentricity < 1 ? Math.ceil(((perihelion(params.eccentricity) + farthest(params.eccentricity)) / 2) ** 1.5 - 1e-9) : 1;
    if (steps % every !== 0) return { ...state, t: state.t + dt, point: nextPt, steps };

    const trail =
      state.trail.length > 2200
        ? [...state.trail.slice(state.trail.length - 2200), [nextPt.x, nextPt.y] as const]
        : [...state.trail, [nextPt.x, nextPt.y] as const];

    const phaseTrail =
      state.phaseTrail.length > 1800
        ? [...state.phaseTrail.slice(state.phaseTrail.length - 1800), [r, pr] as const]
        : [...state.phaseTrail, [r, pr] as const];

    return {
      ...state,
      t: state.t + dt,
      point: nextPt,
      trail,
      phaseTrail,
      steps,
    };
  },

  data: {
    note: `m = ${MASS}, k = ${K_GRAV}; V(r) = -k/r + beta/r^2; time step 0.006 times the setting above`,
    columns: ["t", "x", "y", "px", "py", "E", "L_z"],
    row: (s, q) => [s.t, s.point.x, s.point.y, s.point.px, s.point.py, totalEnergy(s.point, q.beta), angularMomentum(s.point)],
  },

  views(state, params, lens) {
    const e = params.eccentricity;
    const half = halfWidth(e);
    const latus = perihelion(e) * (1 + e);
    const orbitItems: Scene2DItem[] = [
      { type: "curve", points: state.trail, tone: "primary" },
      { type: "body", at: [0, 0], tone: "secondary", size: "lg" },
      { type: "body", at: [state.point.x, state.point.y], tone: "primary", size: "md" },
    ];

    if (lens === "newtonian") {
      const [fx, fy] = centralForce(state.point.x, state.point.y, params.beta);
      orbitItems.push(
        {
          type: "vector",
          from: [state.point.x, state.point.y],
          to: [state.point.x + fx * 0.35, state.point.y + fy * 0.35],
          tone: "force",
          label: "F",
        },
        {
          type: "vector",
          from: [state.point.x, state.point.y],
          to: [state.point.x + state.point.px * 0.45, state.point.y + state.point.py * 0.45],
          tone: "potential",
          label: "p",
        },
      );
    }

    const orbitView: ViewDescriptor = {
      kind: "scene2d",
      id: "orbit",
      title: "Physical Configuration Space (x, y)",
      caption: lens === "newtonian" ? "Force F(r) & momentum p vectors" : "Orbital trace around force centre",
      domain: { x: [-half, half], y: [-half, half] },
      axisLabels: { x: "x", y: "y" },
      items: orbitItems,
    };

    if (lens === "hamiltonian") {
      const last = state.phaseTrail[state.phaseTrail.length - 1];
      return [
        orbitView,
        {
          kind: "plot2d",
          id: "phase",
          title: "Radial Phase Plane (r, p_r)",
          caption:
            e < 1
              ? "The loop closes as long as E and l stay constant, even when the orbit in space precesses"
              : "No loop: the comet comes in with p_r < 0, turns once, and leaves with p_r > 0 for good",
          domain: {
            x: [0.1, Math.max(2.4, 1.06 * farthest(e))],
            y: [-Math.max(1.6, (1.12 * e) / Math.sqrt(latus)), Math.max(1.6, (1.12 * e) / Math.sqrt(latus))],
          },
          axisLabels: { x: "r", y: "p_r" },
          series: [{ label: "(r, p_r)", points: state.phaseTrail, tone: "reference" }],
          markers: last ? [{ at: last, tone: "reference" }] : [],
        },
      ];
    }

    const veffCurve: Array<readonly [number, number]> = [];
    const rMax = Math.max(2.5, 1.06 * farthest(e));
    const top = Math.max(0.7, state.e0 + 0.45);
    for (let r = 0.18; r <= rMax; r += 0.02) {
      const v = effectivePotential(r, state.l0, params.beta);
      if (v <= top + 0.5 && v >= -1.6) veffCurve.push([r, v]);
    }
    const eNow = totalEnergy(state.point, params.beta);
    const rNow = Math.hypot(state.point.x, state.point.y);

    return [
      orbitView,
      {
        kind: "plot2d",
        id: "veff",
        title: "Effective Potential Well V_eff(r)",
        caption:
          e < 1
            ? "Turning points where horizontal energy E meets V_eff(r)"
            : "With E ≥ 0 the line meets V_eff(r) only once: there is a closest distance, but no farthest one",
        domain: { x: [0.15, rMax], y: [-1.25, top] },
        axisLabels: { x: "r", y: "Energy" },
        series: [{ label: "V_eff(r)", points: veffCurve, tone: "potential" }],
        horizontalRules: [{ y: eNow, tone: "force", style: "dashed", label: "E" }],
        markers: [{ at: [rNow, eNow], tone: "primary" }],
      },
    ];
  },

  meters(state, params) {
    const eNow = totalEnergy(state.point, params.beta);
    const lNow = angularMomentum(state.point);
    // E₀ = −½ for every orbit with a = 1. The same unit serves for the others, where E₀ may be zero.
    const relE = Math.abs(eNow - state.e0) / 0.5;
    const kind = Math.abs(state.e0) < 1e-9 ? "just escapes" : state.e0 < 0 ? "bound" : "unbound";
    const rNow = Math.hypot(state.point.x, state.point.y);
    const driftTone = relE < 1e-3 ? "ok" : relE < 2e-2 ? "warn" : "err";

    return [
      { id: "orbits", label: "Time (T₀: period for a = 1)", value: (state.t / (2 * Math.PI)).toFixed(2), unit: "T₀" },
      { id: "energy", label: "Energy E", value: `${(Math.abs(eNow) < 5e-4 ? 0 : eNow).toFixed(3)}, ${kind}` },
      { id: "radius", label: "Radius r", value: rNow.toFixed(3) },
      { id: "angmom", label: "Angular Mom. L_z", value: lNow.toFixed(4) },
      {
        id: "edrift",
        label: "Energy Drift |ΔE| / ½",
        value: (relE * 100).toFixed(3),
        unit: "%",
        tone: driftTone,
      },
    ];
  },

  challenges: [
    {
      id: "kepler-precession-sign",
      kicker: "Prediction Gate 1 · Perturbed Binet Equation",
      question:
        "Suppose we add a small repulsive inverse-cube force (potential V(r) = -k/r + β/r² with β = +0.10 > 0). Before running the orbit, predict what happens to the perihelion:",
      mathLatex:
        "V_{\\text{eff}}(r) = -\\frac{k}{r} + \\frac{l^2 + 2\\mu\\beta}{2\\mu r^2}, \\qquad u''(\\theta) + \\gamma^2 u(\\theta) = \\frac{\\mu k}{l^2}",
      setupPatch: { eccentricity: 0.5, beta: 0.1, integrator: "verlet", dtScale: 1.0 },
      choices: [
        {
          id: "advance",
          text: "It advances forward (Δθ > 2π per radial cycle), just like Mercury's relativistic precession.",
        },
        {
          id: "regress",
          text: "It regresses backward (Δθ = 2π/γ < 2π per radial cycle), arriving at perihelion early.",
        },
        {
          id: "closed",
          text: "It remains strictly closed because 1/r² shares the same scaling as the centrifugal barrier.",
        },
      ],
      correctId: "regress",
      explanation:
        "With β > 0, γ = √(1 + 2μβ/l²) > 1, so cos(γθ) completes one full radial oscillation in Δθ = 2π/γ < 2π. Successive perihelia arrive early (backward regression). Mercury's forward advance requires an extra short-range attraction (β < 0, or -1/r³ in General Relativity).",
    },
    {
      id: "kepler-euler-audit",
      kicker: "Prediction Gate 2 · Forward Euler Against Verlet",
      question:
        "When we switch the unperturbed ellipse (β = 0) from Velocity Verlet to Forward Euler at the same time step, how does the numerical error behave over 5–10 orbits?",
      setupPatch: { eccentricity: 0.4, beta: 0.0, integrator: "euler", dtScale: 3 },
      choices: [
        {
          id: "outward",
          text: "The energy and the angular momentum keep growing, and the planet spirals outwards.",
        },
        {
          id: "oscillate",
          text: "The energy error swings to and fro about zero, and the orbit keeps its size on average.",
        },
        {
          id: "inward",
          text: "The energy drains away at every perihelion, and the planet spirals into the Sun.",
        },
      ],
      correctId: "outward",
      explanation:
        "Forward Euler moves along the tangent, which always lies outside a curved orbit. One step multiplies the angular momentum by exactly 1 + kΔt²/(mr³) > 1, so L_z climbs at every step, although a central force can exert no torque. The energy climbs with it, and the planet drifts outward. Velocity Verlet keeps L_z exact, and its energy error only oscillates.",
    },
  ],

  notes: [
    {
      heading: "Three Formalisms, One Orbit",
      paragraphs: [
        "In Newtonian mechanics, planar central-force motion requires integrating two coupled second-order Cartesian equations. Switching to the Lagrangian in polar coordinates immediately exposes θ as cyclic, reducing the 2D vector problem to 1D radial motion in an effective potential.",
      ],
      equationLatex:
        "\\mathscr{L} = \\tfrac{1}{2}\\mu(\\dot{r}^2 + r^2\\dot{\\theta}^2) - V(r) \\implies p_\\theta = \\mu r^2\\dot{\\theta} = l = \\text{const}",
    },
    {
      heading: "Bertrand's Theorem & Precession Sign",
      paragraphs: [
        "Only two central potentials in nature (-k/r and ½κr²) produce closed bound orbits for all initial conditions. Adding +β/r² shifts the centrifugal barrier l² → l² + 2μβ, modifying the radial-to-orbital frequency ratio γ.",
        "With β < 0 the perihelion advances, as Mercury's does. But this is a model and not general relativity: there the extra attraction in the potential goes like 1/r³, not 1/r². The perihelion moves the same way in both.",
      ],
      equationLatex:
        "\\gamma = \\sqrt{1 + \\frac{2\\mu\\beta}{l^2}}, \\qquad \\Delta\\theta_{\\text{apsidal}} = \\frac{2\\pi}{\\gamma} \\approx 2\\pi\\!\\left(1 - \\frac{\\mu\\beta}{l^2}\\right)",
    },
    {
      heading: "Orbits That Do Not Come Back",
      paragraphs: [
        "The eccentricity follows from the energy. For E < 0 there are two turning points and the orbit is an ellipse. At E = 0 the outer turning point has moved to infinity: the comet just escapes, along a parabola, and slows down towards zero speed. For E > 0 it passes once along a hyperbola and still has speed left far away.",
        "Up to e = 0.75 the orbits here have the same semi-major axis, a = 1. Beyond that they keep the same closest distance, 0.25, so that you can watch one ellipse open up into a parabola and a hyperbola. An open orbit is followed from r = 4.8 on the way in to r = 5 on the way out.",
      ],
      equationLatex: "e = \\sqrt{1 + \\frac{2El^2}{\\mu k^2}}, \\qquad r = \\frac{l^2/\\mu k}{1 + e\\cos\\theta}",
    },
  ],
});
