import { cross3, norm3, type Vec3 } from "../../src/physics/linalg3d";
import { defineLab, type Scene3DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type TopParams = {
  spin: number;
  theta0Deg: number;
  phiDot0: number;
  mgl: number;
};

interface TopState {
  t: number;
  axis: Vec3;
  vel: Vec3;
  psi: number;
  phiUnwrapped: number;
  e0: number;
  pPhi0: number;
  pPsi0: number;
  trail3d: ReadonlyArray<Vec3>;
  track2d: ReadonlyArray<readonly [number, number]>;
}

// Moments of inertia about the fixed pivot O (in kg·m²): symmetric top with I_1 = I_2 = 1.5, I_3 = 1.0.
const I1 = 1.5;
const I3 = 1.0;

function add3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale3(v: Vec3, k: number): Vec3 {
  return [v[0] * k, v[1] * k, v[2] * k];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** Acceleration dv/dt of the unit symmetry axis e_3 on S², free of polar coordinate singularities. */
function axisAccel(axis: Vec3, vel: Vec3, pPsi: number, mgl: number): Vec3 {
  const v2 = dot3(vel, vel);
  const gyro = scale3(cross3(axis, vel), pPsi / I1);
  const zMinusProj: Vec3 = [-axis[2] * axis[0], -axis[2] * axis[1], 1 - axis[2] * axis[2]];
  const grav = scale3(zMinusProj, -mgl / I1);
  return add3(add3(scale3(axis, -v2), gyro), grav);
}

function totalEnergy(axis: Vec3, vel: Vec3, pPsi: number, mgl: number): number {
  return 0.5 * I1 * dot3(vel, vel) + (pPsi * pPsi) / (2 * I3) + mgl * axis[2];
}

function verticalMomentum(axis: Vec3, vel: Vec3, pPsi: number): number {
  const lPerpZ = I1 * (axis[0] * vel[1] - axis[1] * vel[0]);
  return lPerpZ + pPsi * axis[2];
}

function effectivePotential(thetaRad: number, pPhi: number, pPsi: number, mgl: number): number {
  const s = Math.sin(thetaRad);
  const c = Math.cos(thetaRad);
  const diff = pPhi - pPsi * c;
  return (diff * diff) / (2 * I1 * Math.max(1e-8, s * s)) + mgl * c;
}

/**
 * Puts the axis back on the unit sphere and its velocity back in the tangent plane. The equation of motion alone keeps
 * |e_3| = 1 only on paper: any rounding error in the length grows exponentially, and ruins a run after some 12 s.
 */
function ontoSphere(axis: Vec3, vel: Vec3): { axis: Vec3; vel: Vec3 } {
  const unit = scale3(axis, 1 / norm3(axis));
  return { axis: unit, vel: add3(vel, scale3(unit, -dot3(vel, unit))) };
}

/** Orthogonal body frame (e_1, e_2, e_3) from current symmetry axis e_3 and spin angle ψ. */
function bodyTriad(axis: Vec3, psi: number): { e1: Vec3; e2: Vec3 } {
  const horiz = Math.hypot(axis[0], axis[1]);
  const node: Vec3 = horiz > 1e-6 ? [-axis[1] / horiz, axis[0] / horiz, 0] : [1, 0, 0];
  const perp = cross3(axis, node);
  const c = Math.cos(psi);
  const s = Math.sin(psi);
  return {
    e1: add3(scale3(node, c), scale3(perp, s)),
    e2: add3(scale3(node, -s), scale3(perp, c)),
  };
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const loops: Array<readonly [number, number]> = [];
  const rim: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 140; i++) {
    const u = (i / 140) * Math.PI * 2;
    rim.push([Math.cos(u), 0.35 * Math.sin(u)]);
    const th = 0.52 + 0.18 * Math.cos(5 * u);
    loops.push([Math.sin(th) * Math.cos(u - 0.14 * Math.sin(5 * u)), Math.cos(th)]);
  }
  return [
    { role: "secondary", points: rim },
    { role: "primary", points: loops },
    {
      role: "accent",
      points: [
        [0, 0],
        [0.48, 0.86],
      ],
    },
  ];
}

export default defineLab<TopParams, TopState>({
  id: "heavy-symmetric-top",
  kind: "exercise",
  unit: "Chapter 4.6 · The Heavy Top",
  title: "Nutation, Precession and the Sleeping Top",
  subtitle:
    "Launch a symmetric top pivoted at its tip (I_1 = 1.5 kg·m², I_3 = 1.0 kg·m²) and compare the path of its axis on a sphere with its 1D effective potential V_eff(θ).",
  tags: ["Heavy Top", "Effective Potential", "Nutation", "Sleeping Top"],
  sketch: buildSketch,
  lenses: [
    { id: "potential", label: "Effective Potential · V_eff(θ)" },
    { id: "track", label: "Nutation Track · θ(φ)" },
  ],
  defaultParams: {
    spin: 8.0,
    theta0Deg: 45,
    phiDot0: 0.0,
    mgl: 4.5,
  },
  controls: [
    {
      kind: "slider",
      key: "spin",
      label: "Spin rate ω_3",
      unit: "rad/s",
      min: 1.0,
      max: 14.0,
      step: 0.5,
      digits: 1,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "theta0Deg",
      label: "Starting tilt θ_0",
      unit: "°",
      min: 5,
      max: 120,
      step: 5,
      digits: 0,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "phiDot0",
      label: "Starting push φ̇_0",
      unit: "rad/s",
      min: -2.0,
      max: 3.0,
      step: 0.25,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "mgl",
      label: "Gravity torque scale Mgl",
      unit: "N·m",
      min: 1.5,
      max: 7.5,
      step: 1.5,
      digits: 1,
      resetsSimulation: true,
    },
  ],
  presets: [
    { label: "Released from rest (cusps)", patch: { spin: 8.0, theta0Deg: 45, phiDot0: 0.0, mgl: 4.5 } },
    { label: "Gentle forward push (smooth waves)", patch: { spin: 8.0, theta0Deg: 45, phiDot0: 0.25, mgl: 4.5 } },
    { label: "Backward push (loops)", patch: { spin: 8.0, theta0Deg: 45, phiDot0: -1.0, mgl: 4.5 } },
    { label: "Horizontal axle release (θ_0 = 90°)", patch: { spin: 10.0, theta0Deg: 90, phiDot0: 0.0, mgl: 4.5 } },
    { label: "Sleeping top (above threshold)", patch: { spin: 7.5, theta0Deg: 5, phiDot0: 0.0, mgl: 6.0 } },
    { label: "Waking top (below threshold)", patch: { spin: 4.5, theta0Deg: 5, phiDot0: 0.0, mgl: 6.0 } },
  ],
  dt: 0.002,
  stepsPerFrame: 8,

  init(params) {
    const th = (params.theta0Deg * Math.PI) / 180;
    // Goldstein Z-X'-Z'' at φ = 0: line of nodes is +X, so e_3 = (0, -sin θ, cos θ) and d(e_3)/dφ = (sin θ, 0, 0).
    const axis: Vec3 = [0, -Math.sin(th), Math.cos(th)];
    const vel: Vec3 = [params.phiDot0 * Math.sin(th), 0, 0];
    const pPsi0 = I3 * params.spin;
    const e0 = totalEnergy(axis, vel, pPsi0, params.mgl);
    const pPhi0 = verticalMomentum(axis, vel, pPsi0);
    return {
      t: 0,
      axis,
      vel,
      psi: 0,
      phiUnwrapped: 0,
      e0,
      pPhi0,
      pPsi0,
      trail3d: [axis],
      track2d: [[0, params.theta0Deg]],
    };
  },

  step(state, params, dt) {
    const pPsi = state.pPsi0;
    const mgl = params.mgl;

    const a0 = state.axis;
    const v0 = state.vel;
    const k1a = v0;
    const k1v = axisAccel(a0, v0, pPsi, mgl);

    const a1 = add3(a0, scale3(k1a, 0.5 * dt));
    const v1 = add3(v0, scale3(k1v, 0.5 * dt));
    const k2a = v1;
    const k2v = axisAccel(a1, v1, pPsi, mgl);

    const a2 = add3(a0, scale3(k2a, 0.5 * dt));
    const v2 = add3(v0, scale3(k2v, 0.5 * dt));
    const k3a = v2;
    const k3v = axisAccel(a2, v2, pPsi, mgl);

    const a3 = add3(a0, scale3(k3a, dt));
    const v3 = add3(v0, scale3(k3v, dt));
    const k4a = v3;
    const k4v = axisAccel(a3, v3, pPsi, mgl);

    const rawAxis = add3(
      a0,
      scale3(add3(add3(k1a, scale3(k2a, 2)), add3(scale3(k3a, 2), k4a)), dt / 6),
    );
    const rawVel = add3(
      v0,
      scale3(add3(add3(k1v, scale3(k2v, 2)), add3(scale3(k3v, 2), k4v)), dt / 6),
    );

    const { axis: nextAxis, vel: nextVel } = ontoSphere(rawAxis, rawVel);
    const rPerpPrev = Math.hypot(a0[0], a0[1]);
    const rPerpNext = Math.hypot(nextAxis[0], nextAxis[1]);
    let dPhi = 0;
    if (rPerpPrev > 1e-4 && rPerpNext > 1e-4) {
      const phiPrev = Math.atan2(a0[0], -a0[1]);
      const phiNext = Math.atan2(nextAxis[0], -nextAxis[1]);
      dPhi = phiNext - phiPrev;
      if (dPhi > Math.PI) dPhi -= 2 * Math.PI;
      if (dPhi < -Math.PI) dPhi += 2 * Math.PI;
    }
    const phiUnwrapped = state.phiUnwrapped + dPhi;
    const cosMid = 0.5 * (a0[2] + nextAxis[2]);
    const psi = state.psi + params.spin * dt - dPhi * cosMid;
    const thetaDeg = (Math.acos(Math.max(-1, Math.min(1, nextAxis[2] / Math.max(1e-9, norm3(nextAxis))))) * 180) / Math.PI;

    const trail3d =
      state.trail3d.length >= 1800
        ? [...state.trail3d.slice(state.trail3d.length - 1799), nextAxis]
        : [...state.trail3d, nextAxis];

    const phiDeg = (phiUnwrapped * 180) / Math.PI;
    const track2d =
      state.track2d.length >= 1800
        ? [...state.track2d.slice(state.track2d.length - 1799), [phiDeg, thetaDeg] as const]
        : [...state.track2d, [phiDeg, thetaDeg] as const];

    return {
      ...state,
      t: state.t + dt,
      axis: nextAxis,
      vel: nextVel,
      psi,
      phiUnwrapped,
      trail3d,
      track2d,
    };
  },

  data: {
    note: `I_1 = I_2 = ${I1} kg m^2, I_3 = ${I3} kg m^2; Euler angles z-x-z`,
    columns: ["t (s)", "theta (rad)", "phi (rad)", "psi (rad)"],
    row: (s) => [s.t, Math.atan2(Math.hypot(s.axis[0], s.axis[1]), s.axis[2]), s.phiUnwrapped, s.psi],
  },

  views(state, params, lens) {
    const equator: Array<Vec3> = [];
    const meridianX: Array<Vec3> = [];
    const meridianY: Array<Vec3> = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      equator.push([Math.cos(a), Math.sin(a), 0]);
      meridianX.push([Math.cos(a), 0, Math.sin(a)]);
      meridianY.push([0, Math.cos(a), Math.sin(a)]);
    }

    const { e1, e2 } = bodyTriad(state.axis, state.psi);
    const discCenter = scale3(state.axis, 0.72);
    const discRim: Array<Vec3> = [];
    const spokes: Scene3DItem[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const radial = add3(scale3(e1, 0.34 * Math.cos(a)), scale3(e2, 0.34 * Math.sin(a)));
      const pt = add3(discCenter, radial);
      discRim.push(pt);
      if (i % 12 === 0 && i < 48) {
        spokes.push({ type: "curve3d", points: [[0, 0, 0], pt, state.axis], tone: "neutral", emphasis: "faint" });
      }
    }

    const sphereView: ViewDescriptor = {
      kind: "scene3d",
      id: "top-sphere",
      title: "Axis Path on the Unit Sphere",
      caption: "Pivoted at O with I_1 = 1.5 kg·m² and I_3 = 1.0 kg·m² · Curve shows the tip of e_3",
      extent: 1.25,
      items: [
        { type: "curve3d", points: equator, tone: "muted", style: "dashed", emphasis: "faint" },
        { type: "curve3d", points: meridianX, tone: "muted", style: "dashed", emphasis: "faint" },
        { type: "curve3d", points: meridianY, tone: "muted", style: "dashed", emphasis: "faint" },
        { type: "vector3d", from: [0, 0, 0], to: [0, 0, 1.18], tone: "reference", style: "dashed", label: "Z" },
        ...spokes,
        { type: "curve3d", points: discRim, tone: "secondary", emphasis: "normal" },
        { type: "curve3d", points: state.trail3d, tone: "primary", emphasis: "strong" },
        { type: "vector3d", from: [0, 0, 0], to: state.axis, tone: "potential", label: "e_3" },
        { type: "body3d", at: [0, 0, 0], tone: "neutral", size: "sm" },
      ],
    };

    if (lens === "track") {
      const latestPhi = state.track2d[state.track2d.length - 1]?.[0] ?? 0;
      const span = 360;
      const xMin = Math.min(0, latestPhi - span * 0.5);
      const xMax = Math.max(span, latestPhi + span * 0.15);
      const spanMin = Math.max(xMin, xMax - span);
      const last = state.track2d[state.track2d.length - 1];
      return [
        sphereView,
        {
          kind: "plot2d",
          id: "nutation-track",
          title: "Unwrapped Nutation Track θ(φ)",
          caption: "Tilt angle θ against precession angle φ, matching the three patterns of §4.6",
          domain: { x: [spanMin, spanMin + span], y: [0, 130] },
          axisLabels: { x: "φ (°)", y: "θ (°)" },
          series: [{ label: "θ(φ)", points: state.track2d, tone: "primary" }],
          markers: last ? [{ at: last, tone: "primary" }] : [],
        },
      ];
    }

    const ePrime = totalEnergy(state.axis, state.vel, state.pPsi0, params.mgl) - (state.pPsi0 * state.pPsi0) / (2 * I3);
    const yBottom = -params.mgl * 1.15;
    const yTop = Math.max(params.mgl * 1.6, ePrime + params.mgl * 0.9);
    const veffPts: Array<readonly [number, number]> = [];
    for (let deg = 1.5; deg <= 178.5; deg += 1.0) {
      const rad = (deg * Math.PI) / 180;
      const v = effectivePotential(rad, state.pPhi0, state.pPsi0, params.mgl);
      if (v <= yTop * 1.25) {
        veffPts.push([deg, v]);
      }
    }

    // Locate turning angles where V_eff(θ) = E' by bisection across sign changes.
    const turningMarkers: Array<{ at: readonly [number, number]; tone: "force" }> = [];
    for (let deg = 1.5; deg < 177.5; deg += 1.0) {
      const fA = effectivePotential((deg * Math.PI) / 180, state.pPhi0, state.pPsi0, params.mgl) - ePrime;
      const fB = effectivePotential(((deg + 1) * Math.PI) / 180, state.pPhi0, state.pPsi0, params.mgl) - ePrime;
      if (fA * fB <= 0 && Math.abs(fA) < 50 && Math.abs(fB) < 50) {
        let lo = deg;
        let hi = deg + 1;
        let flo = fA;
        for (let it = 0; it < 16; it++) {
          const mid = 0.5 * (lo + hi);
          const fm = effectivePotential((mid * Math.PI) / 180, state.pPhi0, state.pPsi0, params.mgl) - ePrime;
          if (flo * fm <= 0) {
            hi = mid;
          } else {
            lo = mid;
            flo = fm;
          }
        }
        turningMarkers.push({ at: [0.5 * (lo + hi), ePrime], tone: "force" });
      }
    }

    const thetaNowDeg =
      (Math.acos(Math.max(-1, Math.min(1, state.axis[2] / Math.max(1e-9, norm3(state.axis))))) * 180) / Math.PI;

    return [
      sphereView,
      {
        kind: "plot2d",
        id: "veff-theta",
        title: "Effective Potential Well V_eff(θ)",
        caption: "Nutation nods between turning angles θ_1 and θ_2 where E' meets V_eff(θ)",
        domain: { x: [0, 180], y: [yBottom, yTop] },
        axisLabels: { x: "θ (°)", y: "Energy (J)" },
        series: [{ label: "V_eff(θ)", points: veffPts, tone: "potential" }],
        horizontalRules: [{ y: ePrime, tone: "force", style: "dashed", label: "E'" }],
        markers: [...turningMarkers, { at: [thetaNowDeg, ePrime], tone: "primary" }],
      },
    ];
  },

  meters(state, params) {
    const eNow = totalEnergy(state.axis, state.vel, state.pPsi0, params.mgl);
    const pPhiNow = verticalMomentum(state.axis, state.vel, state.pPsi0);
    const thetaDeg =
      (Math.acos(Math.max(-1, Math.min(1, state.axis[2] / Math.max(1e-9, norm3(state.axis))))) * 180) / Math.PI;
    const sleepCrit = (2 * Math.sqrt(params.mgl * I1)) / I3;
    const eScale = Math.max(1, Math.abs(state.e0));
    const drift = Math.abs(eNow - state.e0) / eScale;

    return [
      { id: "tilt", label: "Tilt θ", value: thetaDeg.toFixed(1), unit: "°" },
      { id: "pphi", label: "p_φ (vertical L_z)", value: pPhiNow.toFixed(3), unit: "kg·m²/s" },
      { id: "ppsi", label: "p_ψ = I_3ω_3", value: state.pPsi0.toFixed(2), unit: "kg·m²/s" },
      {
        id: "sleep",
        label: "Sleep threshold ω_c",
        value: sleepCrit.toFixed(2),
        unit: "rad/s",
        tone: params.spin > sleepCrit ? "ok" : "warn",
      },
      {
        id: "edrift",
        label: "Energy error",
        value: (drift * 100).toFixed(4),
        unit: "%",
        tone: drift < 1e-4 ? "ok" : "warn",
      },
    ];
  },

  challenges: [
    {
      id: "top-rest-cusps",
      kicker: "Prediction 1 · Released From Rest",
      question:
        "Hold the spinning top (ω_3 = 8.0 rad/s) tilted at θ_0 = 45° and release the axle completely from rest (θ̇_0 = 0, φ̇_0 = 0). What path does the symmetry axis e_3 trace on the unit sphere?",
      mathLatex:
        "p_\\phi = p_\\psi\\cos\\theta_0 \\implies \\dot{\\phi}(\\theta) = \\frac{p_\\psi(\\cos\\theta_0 - \\cos\\theta)}{I_1\\sin^2\\theta}",
      setupPatch: { spin: 8.0, theta0Deg: 45, phiDot0: 0.0, mgl: 4.5 },
      choices: [
        {
          id: "flat-circle",
          text: "It precesses steadily round a level circle and never dips at all.",
        },
        {
          id: "loops",
          text: "It curls backwards in closed loops, because gravity opposes the spin.",
        },
        {
          id: "cusps",
          text: "It dips, then climbs back again and again to sharp cusps at its starting height.",
        },
      ],
      correctId: "cusps",
      explanation:
        "At release, the top has zero precessional kinetic energy. Because E is conserved, it can acquire φ̇ ≠ 0 only by dipping to θ > 45° (lowering Mgl cos θ). Each time it rises back to θ_1 = 45°, both θ̇ and φ̇ return simultaneously to zero, forming a sharp cusp. Loops need a push backward (φ̇_0 < 0), or a forward push harder than 2Mgl/p_ψ ≈ 1.1 rad/s, and steady circular precession requires launching right at the minimum of V_eff(θ).",
    },
    {
      id: "top-sleeping-threshold",
      kicker: "Prediction 2 · When Does an Upright Top Sleep?",
      question:
        "Set Mgl = 6.0 N·m (with I_1 = 1.5 kg·m² and I_3 = 1.0 kg·m²) and start nearly upright at θ_0 = 5° with φ̇_0 = 0. What happens as air drag lowers the spin from ω_3 = 7.5 rad/s to ω_3 = 4.5 rad/s?",
      mathLatex:
        "V_{\\text{eff}}(\\theta) \\approx Mg\\ell + \\tfrac{1}{2}\\!\\left(\\frac{I_3^2\\omega_3^2}{4I_1} - Mg\\ell\\right)\\theta^2",
      setupPatch: { spin: 4.5, theta0Deg: 5, phiDot0: 0.0, mgl: 6.0 },
      choices: [
        {
          id: "always-stable",
          text: "It stays near 5° all the time, and only precesses a little faster.",
        },
        {
          id: "wakes-below-six",
          text: "It stays near 5° until the spin drops below 6.0 rad/s, then tips far over.",
        },
        {
          id: "falls-straight",
          text: "It stays near 5° until 6.0 rad/s, then falls straight down without precessing.",
        },
      ],
      correctId: "wakes-below-six",
      explanation:
        "With Mgl = 6.0 and I_1 = 1.5, 2√(Mgl I_1)/I_3 = 2√9 / 1.0 = 6.0 rad/s. Above 6.0 rad/s, V_eff(θ) curves steeply upward near θ = 0, confining the 5° disturbance. At 4.5 rad/s, the curvature near θ = 0 becomes negative: the potential minimum shifts deep out toward the equator, so the waking top plunges past 80° into wide nutation loops while still precessing.",
    },
  ],

  notes: [
    {
      heading: "Two Cyclic Angles Reduce Three Degrees of Freedom to One",
      paragraphs: [
        "In the Z–X'–Z'' Euler parametrization, neither the precession angle φ nor the intrinsic spin angle ψ enters the gravitational potential V(θ) = Mgl cos θ. Their conjugate momenta p_ψ = I_3 ω_3 and p_φ = I_1 φ̇ sin²θ + p_ψ cos θ are constants of motion.",
        "Eliminating φ̇ and ψ̇ folds the full 3D motion into 1D oscillation of the tilt angle θ inside an effective potential well V_eff(θ).",
      ],
      equationLatex:
        "E' = \\tfrac{1}{2}I_1\\dot{\\theta}^2 + V_{\\text{eff}}(\\theta), \\qquad V_{\\text{eff}}(\\theta) = \\frac{(p_\\phi - p_\\psi\\cos\\theta)^2}{2I_1\\sin^2\\theta} + Mg\\ell\\cos\\theta",
    },
    {
      heading: "Waves, Cusps, Loops and the Sleeping Top",
      paragraphs: [
        "As θ oscillates between the turning points θ_1 and θ_2, the sign of φ̇(θ) = (p_φ - p_ψ cos θ)/(I_1 sin²θ) shapes the path on the sphere: always positive gives smooth waves, vanishing right at θ_1 gives cusps (release from rest), and reversing sign near θ_1 gives loops.",
        "For an upright top (p_φ = p_ψ), expanding V_eff(θ) around θ = 0 shows that vertical sleep is stable only when I_3 ω_3 > 2√(Mgl I_1).",
      ],
      equationLatex:
        "I_3\\omega_3 > 2\\sqrt{Mg\\ell\\,I_1} \\quad\\Longleftrightarrow\\quad \\omega_3 > \\frac{2\\sqrt{Mg\\ell\\,I_1}}{I_3}",
    },
  ],
});
