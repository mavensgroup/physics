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
}

const MASS = 1;
const K_GRAV = 1;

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
  unit: "Units 2–3 · Central Force & Formalisms",
  title: "Kepler Orbits, Precession & Integrator Audit",
  subtitle:
    "Compare Newtonian force vectors, Lagrangian effective potentials, and Hamiltonian radial phase space while auditing symplectic vs. Euler drift.",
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
      max: 0.75,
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
    { label: "GR-like Advance (β = -0.08)", patch: { eccentricity: 0.5, beta: -0.08, integrator: "verlet" } },
    { label: "Euler Spiral Failure", patch: { eccentricity: 0.4, beta: 0, integrator: "euler", dtScale: 3 } },
  ],
  dt: 0.006,
  stepsPerFrame: 8,

  init(params) {
    const e = params.eccentricity;
    const rp = 1 - e;
    // β/r² adds 2mβ to l² in the radial equation. Choosing l² + 2mβ = mk(1 - e²) makes the orbit
    // r = (1 - e²) / (1 + e cos γθ) for every β: it always turns at 1 ± e, and only γ changes.
    const l = Math.sqrt(MASS * K_GRAV * (1 - e * e) - 2 * MASS * params.beta);
    const point: PhasePoint2D = { x: rp, y: 0, px: 0, py: l / rp };
    return {
      t: 0,
      point,
      e0: totalEnergy(point, params.beta),
      l0: angularMomentum(point),
      trail: [[point.x, point.y]],
      phaseTrail: [[rp, 0]],
    };
  },

  step(state, params, baseDt) {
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
    };
  },

  views(state, params, lens) {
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
      domain: { x: [-2.2, 2.2], y: [-2.2, 2.2] },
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
          caption: "The loop closes as long as E and l stay constant, even when the orbit in space precesses",
          domain: { x: [0.1, 2.4], y: [-1.6, 1.6] },
          axisLabels: { x: "r", y: "p_r" },
          series: [{ label: "(r, p_r)", points: state.phaseTrail, tone: "reference" }],
          markers: last ? [{ at: last, tone: "reference" }] : [],
        },
      ];
    }

    const veffCurve: Array<readonly [number, number]> = [];
    for (let r = 0.18; r <= 2.5; r += 0.02) {
      const v = effectivePotential(r, state.l0, params.beta);
      if (v <= 1.2 && v >= -1.6) veffCurve.push([r, v]);
    }
    const eNow = totalEnergy(state.point, params.beta);
    const rNow = Math.hypot(state.point.x, state.point.y);

    return [
      orbitView,
      {
        kind: "plot2d",
        id: "veff",
        title: "Effective Potential Well V_eff(r)",
        caption: "Turning points where horizontal energy E meets V_eff(r)",
        domain: { x: [0.15, 2.5], y: [-1.25, 0.7] },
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
    const relE = Math.abs((eNow - state.e0) / Math.max(1e-8, Math.abs(state.e0)));
    const rNow = Math.hypot(state.point.x, state.point.y);
    const driftTone = relE < 1e-3 ? "ok" : relE < 2e-2 ? "warn" : "err";

    return [
      { id: "orbits", label: "Kepler Periods", value: (state.t / (2 * Math.PI)).toFixed(2), unit: "T₀" },
      { id: "radius", label: "Radius r", value: rNow.toFixed(3) },
      { id: "angmom", label: "Angular Mom. L_z", value: lNow.toFixed(4) },
      {
        id: "edrift",
        label: "Energy Drift |ΔE/E₀|",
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
      kicker: "Prediction Gate 2 · Non-Symplectic Integrator Failure",
      question:
        "When we switch the unperturbed ellipse (β = 0) from Velocity Verlet to Forward Euler at the same time step, how does the numerical error behave over 5–10 orbits?",
      setupPatch: { eccentricity: 0.4, beta: 0.0, integrator: "euler", dtScale: 3 },
      choices: [
        {
          id: "oscillate",
          text: "Energy error oscillates boundedly around zero, keeping the semi-major axis constant on average.",
        },
        {
          id: "outward",
          text: "Every step lands slightly outside the true orbit, so energy and angular momentum keep growing and the planet spirals outward.",
        },
        {
          id: "inward",
          text: "Numerical damping drains kinetic energy at perihelion, causing the planet to crash into the Sun.",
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
      ],
      equationLatex:
        "\\gamma = \\sqrt{1 + \\frac{2\\mu\\beta}{l^2}}, \\qquad \\Delta\\theta_{\\text{apsidal}} = \\frac{2\\pi}{\\gamma} \\approx 2\\pi\\!\\left(1 - \\frac{\\mu\\beta}{l^2}\\right)",
    },
  ],
});
