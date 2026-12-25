// Pure numerical integrators & invariant diagnostics for Hamiltonian / Lagrangian systems.
// Zero UI dependencies; enforced by scripts/verify-architecture.mjs.

export type IntegratorKind = "verlet" | "rk4" | "euler";

export interface PhasePoint2D {
  x: number;
  y: number;
  px: number;
  py: number;
}

/**
 * Advances a 2D separable Hamiltonian H(r, p) = |p|^2 / (2m) + V(x, y) by dt
 * using Velocity Verlet (symplectic), RK4, or Forward Euler (for audit comparisons).
 */
export function stepSeparable2D(
  state: PhasePoint2D,
  dt: number,
  mass: number,
  force: (x: number, y: number) => [number, number],
  kind: IntegratorKind,
): PhasePoint2D {
  const { x, y, px, py } = state;

  if (kind === "euler") {
    const [fx, fy] = force(x, y);
    return {
      x: x + (px / mass) * dt,
      y: y + (py / mass) * dt,
      px: px + fx * dt,
      py: py + fy * dt,
    };
  }

  if (kind === "verlet") {
    const [fx0, fy0] = force(x, y);
    const pxHalf = px + 0.5 * fx0 * dt;
    const pyHalf = py + 0.5 * fy0 * dt;
    const xNext = x + (pxHalf / mass) * dt;
    const yNext = y + (pyHalf / mass) * dt;
    const [fx1, fy1] = force(xNext, yNext);
    return {
      x: xNext,
      y: yNext,
      px: pxHalf + 0.5 * fx1 * dt,
      py: pyHalf + 0.5 * fy1 * dt,
    };
  }

  // Classic 4th-order Runge-Kutta
  const deriv = (sx: number, sy: number, spx: number, spy: number) => {
    const [fx, fy] = force(sx, sy);
    return { dx: spx / mass, dy: spy / mass, dpx: fx, dpy: fy };
  };

  const k1 = deriv(x, y, px, py);
  const k2 = deriv(
    x + 0.5 * dt * k1.dx,
    y + 0.5 * dt * k1.dy,
    px + 0.5 * dt * k1.dpx,
    py + 0.5 * dt * k1.dpy,
  );
  const k3 = deriv(
    x + 0.5 * dt * k2.dx,
    y + 0.5 * dt * k2.dy,
    px + 0.5 * dt * k2.dpx,
    py + 0.5 * dt * k2.dpy,
  );
  const k4 = deriv(
    x + dt * k3.dx,
    y + dt * k3.dy,
    px + dt * k3.dpx,
    py + dt * k3.dpy,
  );

  return {
    x: x + (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx),
    y: y + (dt / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy),
    px: px + (dt / 6) * (k1.dpx + 2 * k2.dpx + 2 * k3.dpx + k4.dpx),
    py: py + (dt / 6) * (k1.dpy + 2 * k2.dpy + 2 * k3.dpy + k4.dpy),
  };
}

/**
 * Advances a 1D phase-space state (q, p) under H(q, p) = p^2 / (2m) + V(q).
 * Comparing Symplectic Euler (det J === 1) vs Forward Euler (det J > 1) makes Liouville visceral.
 */
export function stepPhase1D(
  q: number,
  p: number,
  dt: number,
  mass: number,
  force: (qVal: number) => number,
  kind: IntegratorKind,
): [number, number] {
  if (kind === "euler") {
    const f = force(q);
    return [q + (p / mass) * dt, p + f * dt];
  }

  if (kind === "verlet") {
    // Symplectic Velocity Verlet in 1D
    const f0 = force(q);
    const pHalf = p + 0.5 * f0 * dt;
    const qNext = q + (pHalf / mass) * dt;
    const f1 = force(qNext);
    return [qNext, pHalf + 0.5 * f1 * dt];
  }

  // RK4 in 1D
  const k1q = p / mass;
  const k1p = force(q);
  const k2q = (p + 0.5 * dt * k1p) / mass;
  const k2p = force(q + 0.5 * dt * k1q);
  const k3q = (p + 0.5 * dt * k2p) / mass;
  const k3p = force(q + 0.5 * dt * k2q);
  const k4q = (p + dt * k3p) / mass;
  const k4p = force(q + dt * k3q);

  return [
    q + (dt / 6) * (k1q + 2 * k2q + 2 * k3q + k4q),
    p + (dt / 6) * (k1p + 2 * k2p + 2 * k3p + k4p),
  ];
}

/**
 * Shoelace formula for the area of a closed boundary polygon in phase space (q_i, p_i).
 */
export function polygonArea(boundary: ReadonlyArray<readonly [number, number]>): number {
  const n = boundary.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const curr = boundary[i]!;
    const next = boundary[(i + 1) % n]!;
    sum += curr[0] * next[1] - next[0] * curr[1];
  }
  return 0.5 * Math.abs(sum);
}
