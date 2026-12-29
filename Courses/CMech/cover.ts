import type { CourseCover, SketchLayer } from "../../src/studio/types";

// The figure at the top of the course page.

/** A precessing orbit r = p / (1 + e cos γθ), held between its two turning-point circles. */
function precessingOrbit(): ReadonlyArray<SketchLayer> {
  const p = 1;
  const e = 0.55;
  const gamma = 8 / 9; // closes after 9 revolutions, tracing 8 petals
  const curve = (r: (theta: number) => number, turns: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const theta = (i / steps) * turns * 2 * Math.PI;
      return [r(theta) * Math.cos(theta), r(theta) * Math.sin(theta)] as const;
    });
  return [
    { role: "accent", points: curve(() => p / (1 - e), 1, 120) },
    { role: "accent", points: curve(() => p / (1 + e), 1, 90) },
    { role: "primary", points: curve((t) => p / (1 + e * Math.cos(gamma * t)), 9, 1080) },
  ];
}

export default {
  caption:
    "An orbit that turns. A little extra attraction, falling as 1/r³, is added to an inverse-square force, and the ellipse no longer closes after one revolution. This one closes after nine. Dashed: the nearest and farthest distances.",
  sketch: precessingOrbit,
} satisfies CourseCover;
