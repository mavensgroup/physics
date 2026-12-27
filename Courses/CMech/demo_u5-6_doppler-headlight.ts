import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type HeadlightParams = {
  beta: number;
  viewDeg: number;
};

interface WaveCrest {
  xEmit: number;
  tEmit: number;
}

interface HeadlightState {
  t: number;
  xSource: number;
  properClock: number;
  nextProperTick: number;
  crests: ReadonlyArray<WaveCrest>;
  flashX: number;
  flashT: number;
}

const LAMBDA0_NM = 656.3; // Hydrogen Hα rest wavelength (Example 6.5)
const C_VIS = 1.25; // visual speed of light in scene units/s (stated in caption)
const TAU_TICK = 0.34; // proper emission period Δτ_0 in seconds (so rest wavelength λ_0,vis = C_VIS * TAU_TICK = 0.425)
const FLIGHT_DURATION = 3.8;
const X_START = -1.9;

/** Transforms an emission angle θ' in the source's rest frame S' to its laboratory angle θ (measured from +v along +x). */
function labAngleFromRest(thetaPrimeRad: number, beta: number): number {
  const cp = Math.cos(thetaPrimeRad);
  const sp = Math.sin(thetaPrimeRad);
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  return Math.atan2(sp / gamma, cp + beta);
}

/** Relativistic Doppler frequency ratio ν_lab / ν_0 for light observed at laboratory angle θ from the source's velocity +x. */
function dopplerRatioAtLabAngle(thetaLabRad: number, beta: number): number {
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  return 1 / (gamma * (1 - beta * Math.cos(thetaLabRad)));
}

function freshFlight(beta: number): HeadlightState {
  const x0 = beta > 0.01 ? X_START * beta : 0;
  return {
    t: 0,
    xSource: x0,
    properClock: 0,
    nextProperTick: TAU_TICK,
    crests: [{ xEmit: x0, tEmit: 0 }],
    flashX: x0,
    flashT: 0,
  };
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const rays: Array<readonly [number, number]> = [];
  const beta = 0.75;
  for (let k = -5; k <= 5; k++) {
    const a = labAngleFromRest((k / 6) * (Math.PI / 2), beta);
    rays.push([0, 0]);
    rays.push([Math.cos(a), Math.sin(a)]);
  }
  const front: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 60; i++) {
    const u = (i / 60) * Math.PI * 2;
    front.push([-0.38 + 0.85 * Math.cos(u), 0.85 * Math.sin(u)]);
  }
  return [
    { role: "secondary", points: front },
    { role: "primary", points: rays },
  ];
}

export default defineLab<HeadlightParams, HeadlightState>({
  id: "doppler-and-headlight",
  kind: "exercise",
  unit: "Chapter 6.5 · Wave Four-Vector, Doppler & Aberration",
  title: "Relativistic Doppler Shift and the Headlight Effect",
  subtitle:
    "Watch a moving emitter launch circular light wavefronts every dilated proper tick γΔτ_0 alongside an isotropic burst of photons swept forward into the cone sin θ_½ = 1/γ.",
  tags: ["Wave Four-Vector", "Relativistic Doppler", "Transverse Redshift", "Headlight Effect"],
  sketch: buildSketch,
  lenses: [
    { id: "spectrum", label: "Doppler Curve · ν_lab / ν_0(θ)" },
    { id: "wavelengths", label: "Hα Line Check · Bars" },
  ],
  defaultParams: {
    beta: 0.8,
    viewDeg: 30,
  },
  controls: [
    {
      kind: "slider",
      key: "beta",
      label: "Source speed β = v/c",
      min: 0.0,
      max: 0.98,
      step: 0.02,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "viewDeg",
      label: "Lab viewing angle θ",
      unit: "°",
      min: 0,
      max: 180,
      step: 5,
      digits: 0,
      resetsSimulation: false,
    },
  ],
  presets: [
    { label: "Source at rest (isotropic, β = 0)", patch: { beta: 0.0, viewDeg: 45 } },
    { label: "Hα spectrum check (β = 0.10, Example 6.5)", patch: { beta: 0.1, viewDeg: 90 } },
    { label: "Transverse time-dilation redshift (β = 0.80, θ = 90°)", patch: { beta: 0.8, viewDeg: 90 } },
    { label: "Headlight cone at β = 0.90 (half inside 25.8°)", patch: { beta: 0.9, viewDeg: 25 } },
    { label: "Ultra-fast beam at β = 0.98 (half inside 11.5°)", patch: { beta: 0.98, viewDeg: 0 } },
  ],
  dt: 0.016,
  stepsPerFrame: 1,

  init(q) {
    return freshFlight(q.beta);
  },

  step(s, q, dt) {
    const t = s.t + dt;
    if (t >= FLIGHT_DURATION) {
      return freshFlight(q.beta);
    }

    const gamma = 1 / Math.sqrt(1 - q.beta * q.beta);
    const v = q.beta * C_VIS;
    const x0 = q.beta > 0.01 ? X_START * q.beta : 0;
    const xSource = x0 + v * t;
    const properClock = s.properClock + dt / gamma;

    let nextProperTick = s.nextProperTick;
    let crests = s.crests;
    if (properClock >= nextProperTick) {
      // Exact lab emission instant for this proper tick: tEmit = nextProperTick * γ.
      const tEmit = nextProperTick * gamma;
      const xEmit = x0 + v * tEmit;
      crests = [...crests.slice(-11), { xEmit, tEmit }];
      nextProperTick += TAU_TICK;
    }

    // Re-fire a fresh 20-photon burst every 1.25 s from the moving source's current position so photons stay inside the frame.
    let flashX = s.flashX;
    let flashT = s.flashT;
    if (t - flashT >= 1.25) {
      flashX = xSource;
      flashT = t;
    }

    return { t, xSource, properClock, nextProperTick, crests, flashX, flashT };
  },

  views(s, q, lens) {
    const gamma = 1 / Math.sqrt(1 - q.beta * q.beta);
    const halfConeRad = Math.asin(Math.min(1, 1 / gamma));

    const items: Scene2DItem[] = [
      {
        type: "curve",
        points: [
          [-3.1, 0],
          [3.1, 0],
        ],
        tone: "muted",
        style: "dashed",
        emphasis: "faint",
      },
    ];

    // Draw expanding circular wavefronts emitted at past proper ticks (crowded in front, stretched behind, dilated by γ at 90°).
    for (const c of s.crests) {
      const rad = C_VIS * Math.max(0, s.t - c.tEmit);
      if (rad < 0.02 || rad > 5.2) continue;
      const ring: Array<readonly [number, number]> = [];
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        ring.push([c.xEmit + rad * Math.cos(a), rad * Math.sin(a)]);
      }
      items.push({ type: "curve", points: ring, tone: "muted", emphasis: "faint" });
    }

    // Live aberrated ray fan anchored on the moving source + flying photon ring from the latest burst vertex (flashX, 0).
    const rBurst = C_VIS * Math.max(0, s.t - s.flashT);
    const nPhotons = 20;
    for (let k = 0; k < nPhotons; k++) {
      const thPrime = (k / nPhotons) * Math.PI * 2 - Math.PI;
      const thLab = labAngleFromRest(thPrime, q.beta);
      const forwardHalf = Math.abs(thPrime) <= Math.PI / 2 + 1e-6;
      const cLab = Math.cos(thLab);
      const sLab = Math.sin(thLab);

      // Instantaneous emission directions moving with the source
      const rayLen = forwardHalf ? 0.95 : 0.72;
      items.push({
        type: "curve",
        points: [
          [s.xSource, 0],
          [s.xSource + rayLen * cLab, rayLen * sLab],
        ],
        tone: forwardHalf ? "primary" : "secondary",
        emphasis: "faint",
      });

      // Flying photons from the burst vertex (kept inside domain [-3.2, 3.2] x [-2.5, 2.5])
      const px = s.flashX + rBurst * cLab;
      const py = rBurst * sLab;
      if (Math.abs(px) <= 3.05 && Math.abs(py) <= 2.35) {
        items.push({
          type: "body",
          at: [px, py],
          tone: forwardHalf ? "primary" : "secondary",
          size: "sm",
        });
      }
    }

    // Moving half-light searchlight cone ±θ_½ attached to the moving source.
    if (q.beta > 0) {
      items.push(
        {
          type: "curve",
          points: [
            [s.xSource, 0],
            [s.xSource + 1.85 * Math.cos(halfConeRad), 1.85 * Math.sin(halfConeRad)],
          ],
          tone: "potential",
          style: "dashed",
          emphasis: "strong",
          label: "sin θ = 1/γ",
        },
        {
          type: "curve",
          points: [
            [s.xSource, 0],
            [s.xSource + 1.85 * Math.cos(halfConeRad), -1.85 * Math.sin(halfConeRad)],
          ],
          tone: "potential",
          style: "dashed",
          emphasis: "strong",
        },
        {
          type: "vector",
          from: [s.xSource, 0],
          to: [s.xSource + 0.65 * q.beta + 0.18, 0],
          tone: "neutral",
          label: "v",
        },
      );
    }

    // Observer viewing direction θ measured from the moving source's forward line of motion
    const viewRad = (q.viewDeg * Math.PI) / 180;
    const obsDist = 1.45;
    const obsX = Math.max(-3.0, Math.min(3.0, s.xSource + obsDist * Math.cos(viewRad)));
    const obsY = Math.max(-2.3, Math.min(2.3, obsDist * Math.sin(viewRad)));
    items.push(
      {
        type: "vector",
        from: [s.xSource, 0],
        to: [obsX, obsY],
        tone: "force",
        style: "dashed",
        label: "angle θ",
      },
      { type: "body", at: [s.xSource, 0], tone: "neutral", size: "md", label: "source" },
    );

    const rayView: ViewDescriptor = {
      kind: "scene2d",
      id: "headlight-rays",
      title: "Moving Relativistic Source, Wavefronts & Photon Burst",
      caption: "Slowed c for display · Crests fire every dilated tick γΔτ_0; half of each 20-photon burst flies inside sin θ = 1/γ",
      domain: { x: [-3.2, 3.2], y: [-2.5, 2.5] },
      axisLabels: { x: "x (lab)", y: "y (lab)" },
      items,
    };

    const liveRatio = dopplerRatioAtLabAngle(viewRad, q.beta);

    if (lens === "wavelengths") {
      const lamApproach = LAMBDA0_NM * Math.sqrt((1 - q.beta) / (1 + q.beta));
      const lamRecede = LAMBDA0_NM * Math.sqrt((1 + q.beta) / (1 - q.beta));
      const lamTransverse = LAMBDA0_NM * gamma;
      const lamMean = 0.5 * (lamApproach + lamRecede);
      const lamAtView = LAMBDA0_NM / liveRatio;

      return [
        rayView,
        {
          kind: "bars",
          id: "halpha-bars",
          title: "Hydrogen Hα Wavelength Shifts (λ_0 = 656.3 nm)",
          caption: "Ives–Stilwell test: the mean of forward and backward wavelengths equals the transverse λ = γ λ_0",
          range: [0, 6800],
          unit: "nm",
          bars: [
            { label: "Rest wavelength λ_0", value: LAMBDA0_NM, tone: "reference" },
            { label: "At chosen angle θ: λ(θ)", value: lamAtView, tone: liveRatio >= 1 ? "primary" : "force" },
            { label: "Directly ahead (0°): blueshifted", value: lamApproach, tone: "primary" },
            { label: "Directly behind (180°): redshifted", value: lamRecede, tone: "force" },
            {
              label: "Transverse (90°) & Ives–Stilwell mean",
              value: lamTransverse,
              detail: `½(λ_ahead + λ_behind) = ${lamMean.toFixed(1)} nm = γ λ_0`,
              tone: "potential",
            },
          ],
        },
      ];
    }

    const dopplerPts: Array<readonly [number, number]> = [];
    for (let deg = 0; deg <= 180; deg += 2) {
      dopplerPts.push([deg, dopplerRatioAtLabAngle((deg * Math.PI) / 180, q.beta)]);
    }
    const maxNu = Math.min(11, Math.max(2.2, dopplerRatioAtLabAngle(0, q.beta) * 1.08));
    const halfConeDeg = (halfConeRad * 180) / Math.PI;

    return [
      rayView,
      {
        kind: "plot2d",
        id: "doppler-angle-plot",
        title: "Doppler Ratio ν_lab / ν_0 Against Lab Angle θ",
        caption: "Above 1.0 is blueshifted; below 1.0 is redshifted (including θ = 90°, where ν_lab = ν_0 / γ)",
        domain: { x: [0, 180], y: [0, maxNu] },
        axisLabels: { x: "Lab viewing angle θ (°)", y: "ν_lab / ν_0" },
        series: [{ label: "ν_lab / ν_0", points: dopplerPts, tone: "primary" }],
        horizontalRules: [{ y: 1.0, tone: "reference", style: "dashed", label: "ν_0" }],
        markers: [
          { at: [q.viewDeg, Math.min(maxNu * 0.99, liveRatio)], tone: "force" },
          ...(q.beta > 0 ? [{ at: [halfConeDeg, Math.min(maxNu * 0.99, gamma)] as const, tone: "potential" as const }] : []),
        ],
      },
    ];
  },

  meters(s, q) {
    const gamma = 1 / Math.sqrt(1 - q.beta * q.beta);
    const viewRad = (q.viewDeg * Math.PI) / 180;
    const ratio = dopplerRatioAtLabAngle(viewRad, q.beta);
    const halfConeDeg = (Math.asin(Math.min(1, 1 / gamma)) * 180) / Math.PI;
    const lamNm = LAMBDA0_NM / ratio;

    return [
      { id: "gamma", label: "Lorentz γ", value: gamma.toFixed(2) },
      { id: "tau", label: "Source proper τ", value: s.properClock.toFixed(2), unit: "s" },
      { id: "cone", label: "Half-light cone θ_½", value: halfConeDeg.toFixed(1), unit: "°" },
      {
        id: "doppler",
        label: "ν_lab / ν_0 at θ",
        value: ratio.toFixed(3),
        tone: Math.abs(ratio - 1) < 1e-3 ? "neutral" : ratio > 1 ? "ok" : "warn",
      },
      { id: "halpha", label: "Hα λ(θ)", value: lamNm.toFixed(1), unit: "nm" },
    ];
  },

  challenges: [
    {
      id: "transverse-doppler-redshift",
      kicker: "Prediction 1 · Looking Sideways at θ = 90°",
      question:
        "A fast atom flies past you at β = 0.80 (γ = 5/3 ≈ 1.67). You observe the light arriving perpendicular to its velocity in the laboratory frame (θ = 90°), where classical acoustics predicts zero Doppler shift. What frequency ν_lab do you measure relative to its rest frequency ν_0?",
      mathLatex:
        "\\nu_{\\text{lab}}(\\theta) = \\frac{\\nu_0}{\\gamma(1 - \\beta\\cos\\theta)}",
      setupPatch: { beta: 0.8, viewDeg: 90 },
      choices: [
        {
          id: "unshifted",
          text: "ν_lab = ν_0 — there is no radial motion along the line of sight at θ = 90°.",
        },
        {
          id: "redshifted-inv-gamma",
          text: "Redshifted to ν_lab = ν_0 / γ = 0.600 ν_0, measuring the time dilation of the moving emitter directly.",
        },
        {
          id: "blueshifted-gamma",
          text: "Blueshifted to ν_lab = γ ν_0 = 1.667 ν_0, because the headlight effect squeezes energy sideways.",
        },
      ],
      correctId: "redshifted-inv-gamma",
      explanation:
        "Look at the wavefront circles directly above the moving source (θ = 90°): because the source emits crests every dilated interval Δt = γΔτ_0, their perpendicular spacing is γλ_0. Setting cos 90° = 0 gives ν_lab = ν_0 / γ = 0.600 ν_0.",
    },
    {
      id: "headlight-half-angle",
      kicker: "Prediction 2 · How Narrow Is the Searchlight?",
      question:
        "A source radiates equally in all directions in its own rest frame while moving at β = 0.90 (γ = 2.294). Within what cone half-angle θ_½ around its forward velocity does half of all emitted photons fly in the laboratory?",
      mathLatex:
        "\\theta' = 90^\\circ \\implies \\cos\\theta_{1/2} = \\beta, \\qquad \\sin\\theta_{1/2} = \\frac{1}{\\gamma}",
      setupPatch: { beta: 0.9, viewDeg: 25 },
      choices: [
        {
          id: "ninety-degrees",
          text: "90° — aberration tilts individual rays, but half still stay in the forward hemisphere.",
        },
        {
          id: "twenty-six-degrees",
          text: "About 25.8° (from sin θ_½ = 1/γ = √(1 − 0.90²) ≈ 0.436, i.e. cos θ_½ = 0.90).",
        },
        {
          id: "five-degrees",
          text: "About 5.7° (from θ_½ ≈ 1 − β = 0.10 rad).",
        },
      ],
      correctId: "twenty-six-degrees",
      explanation:
        "In the source's rest frame, half of each burst (10 of the 20 photons) leaves in the forward hemisphere |θ'| ≤ 90°. Transforming θ' = 90° to the lab frame gives cos θ_½ = β = 0.90 and sin θ_½ = 1/γ ≈ 0.4359, squeezing half the radiation inside 25.8° (and 11.5° at β = 0.98).",
    },
  ],

  notes: [
    {
      heading: "Boosting the Wave Four-Vector K^μ = (ω/c, k)",
      paragraphs: [
        "Because every observer counts the same wave phase Φ = ωt − k·r = K_μ x^μ, K^μ = (ω/c, k) transforms as a contravariant null four-vector.",
        "Boosting from the source's rest frame S' (frequency ν_0, angle θ') to the laboratory frame S (where the source moves at +βc along +x) yields both the relativistic Doppler shift and the aberration of light in a single four-vector step.",
      ],
      equationLatex:
        "\\nu_{\\text{lab}} = \\gamma\\nu_0(1 + \\beta\\cos\\theta') = \\frac{\\nu_0}{\\gamma(1 - \\beta\\cos\\theta)}, \\qquad \\cos\\theta = \\frac{\\cos\\theta' + \\beta}{1 + \\beta\\cos\\theta'}",
    },
    {
      heading: "Transverse Redshift and Headlight Beaming",
      paragraphs: [
        "At θ = 90° in the lab, ν_lab = ν_0 / γ < ν_0 (pure time-dilation redshift), which also equals the wavelength average tested by Ives and Stilwell: ½(λ_ahead + λ_behind) = γ λ_0.",
        "The boundary θ' = 90° enclosing half of an isotropic emitter's photons maps to cos θ_½ = β, or sin θ_½ = 1/γ, sweeping synchrotron and astrophysical jet radiation into a narrow forward beam of opening ~1/γ.",
      ],
      equationLatex:
        "\\sin\\theta_{1/2} = \\frac{1}{\\gamma} = \\sqrt{1 - \\beta^2}, \\qquad \\tfrac{1}{2}(\\lambda_{\\text{approach}} + \\lambda_{\\text{recede}}) = \\gamma\\lambda_0",
    },
  ],
});
