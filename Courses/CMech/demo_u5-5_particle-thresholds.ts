import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type ThresholdParams = {
  mode: string;
  kBeam: number;
  beamMass: number;
  newMass: number;
};

interface ThresholdState {
  t: number;
}

const CYCLE_SECONDS = 3.2;
const COLLISION_T = 1.6;

interface CollisionBudget {
  eTot: number;
  pTot: number;
  kSupply: number;
  sqrtS: number;
  qAvail: number;
  wastedCm: number;
  kThresholdFixed: number;
  kThresholdCollider: number;
  opens: boolean;
  beta1: number;
  beta2: number;
  betaCm: number;
}

function computeBudget(q: ThresholdParams): CollisionBudget {
  const m = q.beamMass;
  const mNew = q.newMass;
  const k = q.kBeam;
  const e1 = m + k;
  const p1 = Math.sqrt(k * (k + 2 * m));
  const beta1 = p1 / e1;

  const isCollider = q.mode === "collider";
  const e2 = isCollider ? m + k : m;
  const p2 = isCollider ? -p1 : 0;
  const beta2 = isCollider ? -beta1 : 0;

  const eTot = e1 + e2;
  const pTot = p1 + p2;
  const kSupply = isCollider ? 2 * k : k;
  const sqrtS = Math.sqrt(Math.max(0, eTot * eTot - pTot * pTot));
  const qAvail = sqrtS - 2 * m;
  const wastedCm = eTot - sqrtS;
  const kThresholdFixed = 2 * mNew + (mNew * mNew) / (2 * m);
  const kThresholdCollider = 0.5 * mNew;
  const opens = qAvail >= mNew - 1e-9;
  const betaCm = pTot / eTot;

  return {
    eTot,
    pTot,
    kSupply,
    sqrtS,
    qAvail,
    wastedCm,
    kThresholdFixed,
    kThresholdCollider,
    opens,
    beta1,
    beta2,
    betaCm,
  };
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const fixedCurve: Array<readonly [number, number]> = [];
  const collLine: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 60; i++) {
    const k = (i / 60) * 3;
    fixedCurve.push([k, Math.sqrt(4 + 2 * k) - 2]);
    collLine.push([k, Math.min(2.4, 2 * k)]);
  }
  return [
    { role: "secondary", points: collLine },
    { role: "primary", points: fixedCurve },
    {
      role: "accent",
      points: [
        [0, 0.85],
        [3, 0.85],
      ],
    },
  ];
}

export default defineLab<ThresholdParams, ThresholdState>({
  id: "particle-production-thresholds",
  kind: "exercise",
  unit: "Chapter 6.4 · Four-Momentum & Collisions",
  title: "Making New Particles: Fixed Target vs. Collider",
  subtitle:
    "Compare the invariant centre-of-momentum energy √s available to create a new particle when a beam hits a stationary target versus an oncoming beam.",
  tags: ["Four-Momentum", "Invariant Mass", "Threshold Energy", "Collider vs Fixed Target"],
  sketch: buildSketch,
  lenses: [
    { id: "budget", label: "Energy Budget · Bars" },
    { id: "curve", label: "Scaling · Usable Energy vs K" },
  ],
  defaultParams: {
    mode: "fixed",
    kBeam: 280,
    beamMass: 938,
    newMass: 135,
  },
  controls: [
    {
      kind: "segmented",
      key: "mode",
      label: "Accelerator Geometry",
      options: [
        { value: "fixed", label: "Fixed target (p_2 = 0)" },
        { value: "collider", label: "Head-on collider (equal K)" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "kBeam",
      label: "Beam kinetic energy K",
      unit: "MeV",
      min: 20,
      max: 3000,
      step: 10,
      digits: 0,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "beamMass",
      label: "Beam & target mass mc²",
      unit: "MeV",
      min: 100,
      max: 1000,
      step: 2,
      digits: 0,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "newMass",
      label: "New particle mass M_new c²",
      unit: "MeV",
      min: 50,
      max: 1050,
      step: 5,
      digits: 0,
      resetsSimulation: false,
    },
  ],
  presets: [
    { label: "π⁰ on fixed target: just open (280 MeV)", patch: { mode: "fixed", kBeam: 280, beamMass: 938, newMass: 135 } },
    { label: "π⁰ on fixed target: naive 2m_π fails (270 MeV)", patch: { mode: "fixed", kBeam: 270, beamMass: 938, newMass: 135 } },
    { label: "π⁰ in head-on collider (70 MeV/beam)", patch: { mode: "collider", kBeam: 70, beamMass: 938, newMass: 135 } },
    { label: "Heavy φ(1020) meson: fixed target (2600 MeV)", patch: { mode: "fixed", kBeam: 2600, beamMass: 938, newMass: 1020 } },
    { label: "Heavy φ(1020) meson: collider (520 MeV/beam)", patch: { mode: "collider", kBeam: 520, beamMass: 938, newMass: 1020 } },
  ],
  dt: 0.016,
  stepsPerFrame: 1,

  init() {
    return { t: 0 };
  },

  step(s, _q, dt) {
    let next = s.t + dt;
    if (next >= CYCLE_SECONDS) next -= CYCLE_SECONDS;
    return { t: next };
  },

  views(s, q, lens) {
    const b = computeBudget(q);
    const items: Scene2DItem[] = [
      {
        type: "curve",
        points: [
          [-2.1, 0],
          [2.1, 0],
        ],
        tone: "muted",
        style: "dashed",
        emphasis: "faint",
      },
    ];

    if (s.t < COLLISION_T) {
      const dtRem = COLLISION_T - s.t;
      const x1 = -b.beta1 * dtRem * 1.15;
      const x2 = -b.beta2 * dtRem * 1.15;
      items.push(
        { type: "vector", from: [x1, 0], to: [x1 + 0.55 * b.beta1, 0], tone: "primary", label: "p_1" },
        { type: "body", at: [x1, 0], tone: "primary", size: "md", label: "m" },
      );
      if (q.mode === "collider") {
        items.push(
          { type: "vector", from: [x2, 0], to: [x2 + 0.55 * b.beta2, 0], tone: "secondary", label: "p_2" },
          { type: "body", at: [x2, 0], tone: "secondary", size: "md", label: "m" },
        );
      } else {
        items.push({ type: "body", at: [0, 0], tone: "secondary", size: "md", label: "target m" });
      }
    } else {
      const dtOut = s.t - COLLISION_T;
      const gCm = 1 / Math.sqrt(Math.max(1e-9, 1 - b.betaCm * b.betaCm));

      if (b.opens) {
        // Exact 3-body CM state: M_new at rest in CM, and the two nucleons carry equal transverse momenta ±p*.
        const eStar = 0.5 * (b.sqrtS - q.newMass);
        const pStar = Math.sqrt(Math.max(0, eStar * eStar - q.beamMass * q.beamMass));

        const eLabNucleon = gCm * eStar;
        const pxLabNucleon = gCm * b.betaCm * eStar;
        const vxNucleon = pxLabNucleon / eLabNucleon;
        const vyNucleon = pStar / eLabNucleon;

        const xN = vxNucleon * dtOut * 1.15;
        const yN = vyNucleon * dtOut * 1.15;
        const xNew = b.betaCm * dtOut * 1.15;

        items.push(
          { type: "curve", points: [[0, 0], [xN, yN]], tone: "primary", emphasis: "faint" },
          { type: "curve", points: [[0, 0], [xN, -yN]], tone: "secondary", emphasis: "faint" },
          { type: "curve", points: [[0, 0], [xNew, 0]], tone: "potential", emphasis: "normal" },
          { type: "vector", from: [xN, yN], to: [xN + 0.42 * vxNucleon, yN + 0.42 * vyNucleon], tone: "primary" },
          { type: "vector", from: [xN, -yN], to: [xN + 0.42 * vxNucleon, -yN - 0.42 * vyNucleon], tone: "secondary" },
          ...(Math.abs(b.betaCm) > 0.03
            ? [{ type: "vector" as const, from: [xNew, 0] as const, to: [xNew + 0.48 * b.betaCm, 0] as const, tone: "potential" as const, label: "p_CM" }]
            : []),
          { type: "body", at: [xN, yN], tone: "primary", size: "md", label: "m" },
          { type: "body", at: [xN, -yN], tone: "secondary", size: "md", label: "m" },
          { type: "body", at: [xNew, 0], tone: "potential", size: "lg", label: "M_new" },
        );
      } else {
        // Below threshold: elastic scattering in CM at 35° so no new particle appears.
        const eStar = 0.5 * b.sqrtS;
        const pStar = Math.sqrt(Math.max(0, eStar * eStar - q.beamMass * q.beamMass));
        const pxCm = pStar * Math.cos(0.6);
        const pyCm = pStar * Math.sin(0.6);

        const eLabA = gCm * (eStar + b.betaCm * pxCm);
        const pxLabA = gCm * (pxCm + b.betaCm * eStar);
        const eLabB = gCm * (eStar - b.betaCm * pxCm);
        const pxLabB = gCm * (-pxCm + b.betaCm * eStar);

        const xA = (pxLabA / eLabA) * dtOut * 1.15;
        const yA = (pyCm / eLabA) * dtOut * 1.15;
        const xB = (pxLabB / eLabB) * dtOut * 1.15;
        const yB = (-pyCm / eLabB) * dtOut * 1.15;

        items.push(
          { type: "curve", points: [[0, 0], [xA, yA]], tone: "muted", style: "dashed" },
          { type: "curve", points: [[0, 0], [xB, yB]], tone: "muted", style: "dashed" },
          { type: "body", at: [xA, yA], tone: "primary", size: "md", label: "m (elastic)" },
          { type: "body", at: [xB, yB], tone: "secondary", size: "md", label: "m" },
        );
      }
    }

    const chamberView: ViewDescriptor = {
      kind: "scene2d",
      id: "collision-chamber",
      title: "Laboratory Collision (m + m → m + m + M_new)",
      caption: "Velocities scale with β = pc/E · M_new appears at the vertex only when √s ≥ 2m + M_new",
      domain: { x: [-2.2, 2.2], y: [-2.0, 2.0] },
      axisLabels: { x: "x (scaled)", y: "y (scaled)" },
      items,
    };

    if (lens === "curve") {
      const fixedPts: Array<readonly [number, number]> = [];
      const collPts: Array<readonly [number, number]> = [];
      for (let k = 0; k <= 3000; k += 50) {
        const qFix = Math.sqrt(4 * q.beamMass * q.beamMass + 2 * q.beamMass * k) - 2 * q.beamMass;
        fixedPts.push([k, qFix]);
        collPts.push([k, 2 * k]);
      }
      return [
        chamberView,
        {
          kind: "plot2d",
          id: "usable-energy-curve",
          title: "Usable CM Energy (√s − 2mc²) Against Beam K",
          caption: "Collider energy grows linearly as 2K; fixed-target usable energy bends over as √(2mc²K)",
          domain: { x: [0, 3000], y: [0, 3200] },
          axisLabels: { x: "Beam K (MeV)", y: "Usable CM energy (MeV)" },
          series: [
            { label: "Collider (2K)", points: collPts, tone: "secondary", style: "dashed" },
            { label: "Fixed target", points: fixedPts, tone: "primary" },
          ],
          horizontalRules: [{ y: q.newMass, tone: "force", style: "dashed", label: "M_new c²" }],
          markers: [{ at: [q.kBeam, Math.min(3180, b.qAvail)], tone: b.opens ? "potential" : "force" }],
        },
      ];
    }

    return [
      chamberView,
      {
        kind: "bars",
        id: "energy-budget-bars",
        title: "Relativistic Energy and Momentum Budget",
        caption: "Fixed targets lock energy into forward CM motion; head-on colliders make p_tot = 0",
        range: [0, 6000],
        unit: "MeV",
        bars: [
          { label: "Total kinetic energy supplied", value: b.kSupply, tone: "primary" },
          {
            label: "Locked in forward CM drift (E_tot − √s)",
            value: b.wastedCm,
            detail: "Cannot be converted into rest mass because total momentum p_tot is conserved",
            tone: "force",
          },
          {
            label: "Usable CM energy (√s − 2mc²)",
            value: b.qAvail,
            detail: "Must reach M_new c² for the new particle to form",
            tone: "potential",
          },
          { label: "Required rest energy M_new c²", value: q.newMass, tone: "secondary" },
          { label: "Total lab momentum p_tot c", value: Math.abs(b.pTot), tone: "reference" },
        ],
      },
    ];
  },

  meters(_s, q) {
    const b = computeBudget(q);
    const kTh = q.mode === "collider" ? b.kThresholdCollider : b.kThresholdFixed;
    return [
      { id: "sqrts", label: "Invariant √s", value: b.sqrtS.toFixed(1), unit: "MeV" },
      { id: "usable", label: "Usable √s − 2mc²", value: b.qAvail.toFixed(1), unit: "MeV" },
      { id: "kth", label: "Threshold K_th", value: kTh.toFixed(1), unit: "MeV" },
      {
        id: "status",
        label: "Channel",
        value: b.opens ? "Open (creates M_new)" : "Below threshold",
        tone: b.opens ? "ok" : "warn",
      },
    ];
  },

  challenges: [
    {
      id: "pion-fixed-target-threshold",
      kicker: "Prediction 1 · Neutral Pion on a Fixed Target",
      question:
        "A proton (mc² = 938 MeV) strikes a stationary proton to create a neutral pion (M_new c² = 135 MeV) via p + p → p + p + π⁰. How much kinetic energy must the beam proton carry?",
      mathLatex:
        "P_{\\text{tot},\\mu}P_{\\text{tot}}^\\mu = (2m_p + m_\\pi)^2 c^2 \\quad\\text{at CM threshold}",
      setupPatch: { mode: "fixed", kBeam: 280, beamMass: 938, newMass: 135 },
      choices: [
        {
          id: "rest-mass-135",
          text: "135 MeV — just enough to pay for the pion's rest energy m_π c².",
        },
        {
          id: "newtonian-270",
          text: "Exactly 270 MeV (2m_π c²), because half the kinetic energy stays in centre-of-mass motion.",
        },
        {
          id: "relativistic-280",
          text: "About 280 MeV — slightly more than 2m_π c², from K_th = (2m_π + m_π²/(2m_p))c².",
        },
      ],
      correctId: "relativistic-280",
      explanation:
        "Equating the lab invariant s = 4m_p²c⁴ + 2m_p c² K_th to the CM threshold invariant (2m_p + m_π)²c⁴ gives K_th = 2(135) + 135²/(2 × 938) = 270 + 9.7 = 279.7 MeV. Try K = 270 MeV in the simulation: usable CM energy reaches only 130.5 MeV, still 4.5 MeV short.",
    },
    {
      id: "heavy-meson-collider-advantage",
      kicker: "Prediction 2 · Why High-Energy Physics Uses Colliders",
      question:
        "To produce a heavy φ meson (M_new c² = 1020 MeV, heavier than a proton) in p + p → p + p + φ, compare the required beam kinetic energy on a fixed target versus per beam in a head-on collider:",
      mathLatex:
        "K_{\\text{th, fixed}} = 2M_{\\text{new}}c^2 + \\frac{(M_{\\text{new}}c^2)^2}{2m_p c^2}, \\qquad K_{\\text{th, collider}} = \\tfrac{1}{2}M_{\\text{new}}c^2",
      setupPatch: { mode: "fixed", kBeam: 2600, beamMass: 938, newMass: 1020 },
      choices: [
        {
          id: "factor-two",
          text: "A fixed target always needs twice the total kinetic energy of a collider (2040 MeV vs. 1020 MeV).",
        },
        {
          id: "quadratic-penalty",
          text: "The collider needs 510 MeV per beam (1020 MeV total), whereas the fixed target needs 2595 MeV because the M_new²/(2m_p) penalty grows quadratically.",
        },
        {
          id: "same-total",
          text: "Both machines require 1020 MeV of total kinetic energy by conservation of four-momentum.",
        },
      ],
      correctId: "quadratic-penalty",
      explanation:
        "In a symmetric head-on collider p_tot = 0, so every MeV of kinetic energy contributes directly to √s: 510 MeV per beam suffices. On a fixed target, K_th = 2(1020) + 1020²/(1876) = 2595 MeV: over 60% of the beam's kinetic energy remains locked in forward motion of the three final particles.",
    },
  ],

  notes: [
    {
      heading: "Solving Thresholds Without Velocities via Invariant s",
      paragraphs: [
        "Total four-momentum P_tot^μ = (E_tot/c, p_tot) is conserved, so its squared Minkowski norm s = (E_tot/c)² − p_tot² has the same value in the laboratory frame and in the centre-of-momentum (CM) frame.",
        "At threshold, the final particles are produced motionless relative to one another in the CM frame, fixing s_th = (2m + M_new)² c².",
      ],
      equationLatex:
        "s = \\left(\\frac{E_{\\text{tot}}}{c}\\right)^{\\!2} - \\mathbf{p}_{\\text{tot}}^2 = (2m + M_{\\text{new}})^2 c^2",
    },
    {
      heading: "Fixed Target vs. Colliding Beams",
      paragraphs: [
        "For a beam of kinetic energy K hitting a stationary target of equal mass m, E_tot = 2mc² + K and (p_tot c)² = K(K + 2mc²), giving s c² = 4m²c⁴ + 2mc²K and a threshold that grows quadratically when M_new ≫ m.",
        "For two counter-rotating beams of equal kinetic energy K, p_tot = 0 in the lab frame itself: √s c² = 2mc² + 2K, so K_th = ½ M_new c² per beam with zero wasted drift energy.",
      ],
      equationLatex:
        "K_{\\text{th, fixed}} = \\left(2M_{\\text{new}} + \\frac{M_{\\text{new}}^2}{2m}\\right)c^2, \\qquad K_{\\text{th, collider}} = \\tfrac{1}{2}M_{\\text{new}}c^2",
    },
  ],
});
