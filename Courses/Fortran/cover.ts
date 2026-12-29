import type { CourseCover, SketchLayer } from "../../src/studio/types";

// The figure at the top of the course page.

/**
 * The Lorenz attractor, computed twice from starting points 10⁻⁶ apart (RK4).
 * The first run lies on top of the second, so they look like one line until they part.
 */
function lorenzTwice(): ReadonlyArray<SketchLayer> {
  type State = readonly [number, number, number];
  const f = ([x, y, z]: State): State => [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z];
  const add = (s: State, k: State, h: number): State => [s[0] + h * k[0], s[1] + h * k[1], s[2] + h * k[2]];
  const dt = 0.008;
  const rk4 = (s: State): State => {
    const k1 = f(s);
    const k2 = f(add(s, k1, dt / 2));
    const k3 = f(add(s, k2, dt / 2));
    const k4 = f(add(s, k3, dt));
    return add(add(add(add(s, k1, dt / 6), k2, dt / 3), k3, dt / 3), k4, dt / 6);
  };
  const run = (start: State) => {
    const path = [start];
    for (let i = 0, s = start; i < 2400; i++) path.push((s = rk4(s)));
    return path;
  };
  const a = run([1, 1, 20]);
  const b = run([1 + 1e-6, 1, 20]);
  const view = (path: State[]) => path.map(([x, , z]) => [x, z] as const);
  return [
    { role: "secondary", points: view(b) },
    { role: "primary", points: view(a) },
  ];
}

export default {
  caption:
    "The same equations, solved twice from starting points one millionth apart. The two runs look like one line, until they part. These are Lorenz's equations, a simple model of air warmed from below.",
  sketch: lorenzTwice,
} satisfies CourseCover;
