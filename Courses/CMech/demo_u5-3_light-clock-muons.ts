import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type MuonParams = {
  beta: number;
  heightKm: number;
};

interface MuonState {
  tAnim: number;
}

const C_KM_PER_US = 0.299792458; // km / μs
const TAU0_US = 2.2; // proper mean lifetime of a muon in μs
const CYCLE_ANIM = 3.2; // seconds on screen for one journey from creation to sea level

function buildSketch(): ReadonlyArray<SketchLayer> {
  const zigzag: Array<readonly [number, number]> = [
    [-0.9, 0.8],
    [-0.45, -0.2],
    [0.0, 0.8],
    [0.45, -0.2],
    [0.9, 0.8],
  ];
  const decay: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 50; i++) {
    const u = i / 50;
    decay.push([-0.9 + 1.8 * u, -0.7 + 1.2 * Math.exp(-2.2 * u)]);
  }
  return [
    { role: "primary", points: zigzag },
    { role: "accent", points: decay },
  ];
}

export default defineLab<MuonParams, MuonState>({
  id: "light-clock-and-muons",
  kind: "demo",
  unit: "Chapter 6.1 · Time Dilation & Length Contraction",
  title: "Light Clock and Cosmic-Ray Muons",
  subtitle:
    "Watch one muon journey simultaneously from the ground (full altitude H, slow dilated clock) and from the muon's rest frame (normal clock, contracted atmosphere H/γ), from β = 0.200 to 0.998.",
  tags: ["Light Clock", "Time Dilation", "Length Contraction", "Cosmic-Ray Muons"],
  sketch: buildSketch,
  lenses: [
    { id: "frames", label: "Two Frames · Ground vs Muon" },
    { id: "survival", label: "Survival Curve · N / N_0" },
  ],
  steps: [
    {
      id: "low-speed-newtonian",
      title: "1. Low Speed (β = 0.300): Both Frames Nearly Agree on H and t",
      prose:
        "Start at β = 0.300 (γ = 1.048) and H = 6 km. At modest speeds the Lorentz factor is barely above 1: the muon's light clock ticks nearly as fast as a ground clock, the atmosphere in S' contracts by less than 5% (H/γ = 5.72 km), and almost every muon decays long before reaching sea level.",
      equationLatex:
        "\\beta = 0.300 \\implies \\gamma = \\frac{1}{\\sqrt{1 - 0.09}} \\approx 1.048, \\qquad H' = \\frac{H}{\\gamma} \\approx 0.954\\,H",
      patch: { beta: 0.3, heightKm: 6 },
    },
    {
      id: "light-clock-pythagoras",
      title: "2. Why the Moving Light Clock Runs Slow (β = 0.980)",
      prose:
        "Raise the speed to β = 0.980 (γ = 5.03) at H = 6 km. Compare the photon bouncing inside the falling muon's clock (left) with the photon in its own rest frame (right). In S', the photon crosses mirror gap d horizontally; in S, the mirrors plunge downward while it crosses, stretching its path into a steep diagonal hypotenuse cΔt = γ d.",
      equationLatex:
        "(c\\Delta t)^2 = d^2 + (v\\Delta t)^2 \\implies \\Delta t = \\frac{\\Delta\\tau}{\\sqrt{1 - v^2/c^2}} = \\gamma\\Delta\\tau",
      patch: { beta: 0.98, heightKm: 6 },
    },
    {
      id: "cosmic-ray-muons",
      title: "3. Cosmic-Ray Muons at β = 0.998 (Example 6.1)",
      prose:
        "Set H = 10 km and β = 0.998 (γ = 15.82). Without relativity, e^{−H/(vτ_0)} ≈ 2.5 × 10⁻⁷ (virtually no survivors). With relativity, the ground observer sees mean lifetime γτ_0 = 34.8 μs carrying the muon across 10 km; the muon sees an undilated 2.20 μs lifetime, but the atmosphere has contracted to H/γ = 0.63 km. Both calculate 38.3% survival.",
      equationLatex:
        "\\frac{N_{\\text{ground}}}{N_0} = e^{-H/(v\\gamma\\tau_0)} = e^{-(H/\\gamma)/(v\\tau_0)} = \\frac{N_{\\text{muon}}}{N_0} \\approx 38.3\\%",
      patch: { beta: 0.998, heightKm: 10 },
    },
    {
      id: "survival-exponential-lens",
      title: "4. Comparing Relativistic vs. Newtonian Survival",
      prose:
        "Switch to the Survival Curve lens at β = 0.994 (γ = 9.14) and H = 10 km. The dashed curve shows the rapid Newtonian die-off exp(−z/(vτ_0)) with scale length 0.66 km; the solid curve shows the true decay with scale length γvτ_0 = 5.99 km, matching sea-level cosmic-ray detectors.",
      equationLatex:
        "N(d) = N_0\\,\\exp\\!\\left(-\\frac{d}{\\gamma v\\tau_0}\\right)",
      lens: "survival",
      patch: { beta: 0.994, heightKm: 10 },
    },
  ],
  defaultParams: {
    beta: 0.998,
    heightKm: 10,
  },
  controls: [
    {
      kind: "slider",
      key: "beta",
      label: "Muon speed β = v/c",
      min: 0.2,
      max: 0.998,
      step: 0.002,
      digits: 3,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "heightKm",
      label: "Creation altitude H",
      unit: "km",
      min: 2,
      max: 20,
      step: 1,
      digits: 0,
      resetsSimulation: false,
    },
  ],
  dt: 0.016,
  stepsPerFrame: 1,

  init() {
    return { tAnim: 0 };
  },

  step(s, _q, dt) {
    let next = s.tAnim + dt;
    if (next >= CYCLE_ANIM) next -= CYCLE_ANIM;
    return { tAnim: next };
  },

  views(s, q, lens) {
    const gamma = 1 / Math.sqrt(1 - q.beta * q.beta);
    const vKmUs = q.beta * C_KM_PER_US;
    const tLabTotal = q.heightKm / vKmUs; // μs in ground frame
    const tauTotal = tLabTotal / gamma; // μs in muon frame
    const hPrime = q.heightKm / gamma; // contracted km in muon frame

    const u = Math.min(1, s.tAnim / (CYCLE_ANIM * 0.86));
    const zMuon = q.heightKm * (1 - u);

    // Schematic light clock whose proper half-bounce period is scaled to H/c so zig-zags stay crisp from β = 0.200 to 0.998.
    const clockHalfW = 1.35;
    const tickPeriodProper = Math.max(0.4, (q.heightKm / C_KM_PER_US) / 8);
    const totalBounces = tauTotal / tickPeriodProper;
    const bouncesNow = u * totalBounces;

    const zigPts: Array<readonly [number, number]> = [];
    const nSamples = Math.min(600, Math.max(120, Math.ceil(totalBounces * 18)));
    for (let i = 0; i <= nSamples; i++) {
      const f = (i / nSamples) * u;
      const b = f * totalBounces;
      const k = Math.floor(b);
      const rem = b - k;
      const xLocal = k % 2 === 0 ? -clockHalfW + 2 * clockHalfW * rem : clockHalfW - 2 * clockHalfW * rem;
      zigPts.push([xLocal, q.heightKm * (1 - f)]);
    }
    const photonNowS = zigPts[zigPts.length - 1] ?? [-clockHalfW, zMuon];

    const groundItems: Scene2DItem[] = [
      {
        type: "curve",
        points: [
          [-9.5, 0],
          [9.5, 0],
        ],
        tone: "neutral",
        emphasis: "strong",
        label: "sea level",
      },
      {
        type: "curve",
        points: [
          [-9.5, q.heightKm],
          [9.5, q.heightKm],
        ],
        tone: "muted",
        style: "dashed",
        label: "creation H",
      },
      {
        type: "curve",
        points: [
          [-clockHalfW, zMuon - 0.55],
          [-clockHalfW, zMuon + 0.55],
        ],
        tone: "secondary",
        emphasis: "strong",
      },
      {
        type: "curve",
        points: [
          [clockHalfW, zMuon - 0.55],
          [clockHalfW, zMuon + 0.55],
        ],
        tone: "secondary",
        emphasis: "strong",
      },
      { type: "curve", points: zigPts, tone: "potential" },
      { type: "body", at: photonNowS, tone: "potential", size: "sm", label: "photon" },
      { type: "body", at: [0, zMuon], tone: "primary", size: "md", label: "muon" },
    ];

    const groundView: ViewDescriptor = {
      kind: "scene2d",
      id: "muon-ground-frame",
      title: "Ground Frame S: Full Height H, Dilated Light Clock",
      caption: "Schematic light-clock width · Diagonal photon path stretches each tick to Δt = γ Δτ",
      domain: { x: [-10.5, 10.5], y: [-1.8, 21.5] },
      axisLabels: { x: "Transverse x (schematic)", y: "Altitude z (km)" },
      items: groundItems,
    };

    if (lens === "survival") {
      const relCurve: Array<readonly [number, number]> = [];
      const newtCurve: Array<readonly [number, number]> = [];
      for (let i = 0; i <= 80; i++) {
        const d = (i / 80) * q.heightKm;
        relCurve.push([d, 100 * Math.exp(-d / (gamma * vKmUs * TAU0_US))]);
        newtCurve.push([d, 100 * Math.exp(-d / (vKmUs * TAU0_US))]);
      }
      const distNow = u * q.heightKm;
      const survNow = 100 * Math.exp(-distNow / (gamma * vKmUs * TAU0_US));
      return [
        groundView,
        {
          kind: "plot2d",
          id: "muon-survival-plot",
          title: "Surviving Fraction N / N_0 vs. Distance Fallen",
          caption: "Solid: relativistic survival exp(−d / γvτ_0) · Dashed: Newtonian prediction without time dilation",
          domain: { x: [0, q.heightKm], y: [0, 105] },
          axisLabels: { x: "Distance travelled d (km)", y: "Surviving (%)" },
          series: [
            { label: "No dilation (Newton)", points: newtCurve, tone: "muted", style: "dashed" },
            { label: "Relativistic (S & S')", points: relCurve, tone: "primary" },
          ],
          markers: [{ at: [distNow, survNow], tone: "primary" }],
        },
      ];
    }

    const seaPrimeZ = u * hPrime;
    const kNow = Math.floor(bouncesNow);
    const remNow = bouncesNow - kNow;
    const xPhotonPrime = kNow % 2 === 0 ? -clockHalfW + 2 * clockHalfW * remNow : clockHalfW - 2 * clockHalfW * remNow;

    const muonItems: Scene2DItem[] = [
      {
        type: "curve",
        points: [
          [-9.5, q.heightKm],
          [9.5, q.heightKm],
        ],
        tone: "muted",
        style: "dashed",
        emphasis: "faint",
        label: "uncontracted H",
      },
      {
        type: "curve",
        points: [
          [-9.5, seaPrimeZ],
          [9.5, seaPrimeZ],
        ],
        tone: "neutral",
        emphasis: "strong",
        label: "rising ground",
      },
      {
        type: "vector",
        from: [-6.5, seaPrimeZ],
        to: [-6.5, Math.min(20.8, seaPrimeZ + 2.2)],
        tone: "reference",
        label: "v",
      },
      {
        type: "curve",
        points: [
          [-clockHalfW, hPrime - 0.55],
          [-clockHalfW, hPrime + 0.55],
        ],
        tone: "secondary",
        emphasis: "strong",
      },
      {
        type: "curve",
        points: [
          [clockHalfW, hPrime - 0.55],
          [clockHalfW, hPrime + 0.55],
        ],
        tone: "secondary",
        emphasis: "strong",
      },
      {
        type: "curve",
        points: [
          [-clockHalfW, hPrime],
          [clockHalfW, hPrime],
        ],
        tone: "potential",
        style: "dashed",
      },
      { type: "body", at: [xPhotonPrime, hPrime], tone: "potential", size: "sm", label: "photon" },
      { type: "body", at: [0, hPrime], tone: "primary", size: "md", label: "muon (at rest)" },
    ];

    return [
      groundView,
      {
        kind: "scene2d",
        id: "muon-rest-frame",
        title: "Muon Rest Frame S': Contracted Atmosphere H' = H / γ",
        caption: "Plotted on the identical km scale · The photon bounces straight across while sea level starts only H/γ away",
        domain: { x: [-10.5, 10.5], y: [-1.8, 21.5] },
        axisLabels: { x: "Transverse x' (schematic)", y: "z' (km)" },
        items: muonItems,
      },
    ];
  },

  meters(_s, q) {
    const gamma = 1 / Math.sqrt(1 - q.beta * q.beta);
    const vKmUs = q.beta * C_KM_PER_US;

    const tGround = q.heightKm / vKmUs;
    const survGround = 100 * Math.exp(-tGround / (gamma * TAU0_US));

    const hMuon = q.heightKm / gamma;
    const tauMuon = hMuon / vKmUs;
    const survMuon = 100 * Math.exp(-tauMuon / TAU0_US);

    return [
      { id: "gamma", label: "Lorentz γ", value: gamma.toFixed(2) },
      { id: "times", label: "Flight (Δt, Δτ)", value: `${tGround.toFixed(1)}, ${tauMuon.toFixed(2)}`, unit: "μs" },
      { id: "hprime", label: "Contracted H' = H/γ", value: hMuon.toFixed(2), unit: "km" },
      { id: "surv-s", label: "Surviving (ground S)", value: survGround.toFixed(2), unit: "%", tone: "ok" },
      { id: "surv-sp", label: "Surviving (muon S')", value: survMuon.toFixed(2), unit: "%", tone: "ok" },
    ];
  },

  challenges: [
    {
      id: "muon-frame-agreement",
      kicker: "Concept Check · Who Owns Proper Time and Proper Length?",
      question:
        "In the muon's own rest frame S', its mean lifetime is an undilated τ_0 = 2.20 μs — far too short to cross 10 km even at speed c (cτ_0 = 0.66 km). Why does the muon's frame still predict that 38.3% of β = 0.998 muons reach sea level?",
      mathLatex:
        "H' = \\frac{H}{\\gamma}, \\qquad \\Delta\\tau = \\frac{H'}{v} = \\frac{H}{\\gamma v} = \\frac{\\Delta t}{\\gamma}",
      setupPatch: { beta: 0.998, heightKm: 10 },
      choices: [
        {
          id: "both-dilate-and-contract",
          text: "In S' the muon benefits from both effects at once: its lifetime dilates to γτ_0 AND the atmosphere shrinks to H/γ.",
        },
        {
          id: "atmosphere-contracts",
          text: "The 10 km atmosphere is at rest in the ground frame, so in S' it rushes upward as a Lorentz-contracted column of thickness H' = H/γ = 0.632 km, arriving in 2.11 μs < τ_0.",
        },
        {
          id: "faster-than-c",
          text: "In S' the ground approaches faster than c at speed γv ≈ 15.8 c.",
        },
      ],
      correctId: "atmosphere-contracts",
      explanation:
        "Proper time τ_0 belongs to the muon (one clock present at birth and decay), whereas proper length H = 10 km belongs to the Earth. In S' the clock is not dilated, so you must never apply γ twice; instead the moving atmosphere contracts to H/γ = 0.632 km, giving the exact same exponent H'/(vτ_0) = H/(γvτ_0) = 0.960 and 38.3% survival.",
    },
  ],

  notes: [
    {
      heading: "Two Frames, One Invariant Number of Survivors",
      paragraphs: [
        "Whether a muon reaches a sea-level scintillator before decaying is a frame-independent physical event. In the Earth frame S, the distance is the proper length H while the moving muon's mean lifetime is dilated to γτ_0.",
        "In the muon's rest frame S', its lifetime is the proper time τ_0 while the moving column of air is Lorentz-contracted to H' = H/γ. Both observers obtain the identical ratio Δτ/τ_0 = H/(γvτ_0).",
      ],
      equationLatex:
        "\\frac{N}{N_0} = \\exp\\!\\left(-\\frac{H}{v(\\gamma\\tau_0)}\\right) = \\exp\\!\\left(-\\frac{H/\\gamma}{v\\tau_0}\\right)",
    },
  ],
});
