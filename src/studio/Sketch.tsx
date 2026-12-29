import { useEffect, useMemo, useRef } from "react";
import type { SketchLayer } from "./types";

/**
 * A line drawing from real equations. It can trace itself: once on arrival, or whenever its link is pointed at.
 * Accent lines are the frame of reference, so they stand still. Every other line runs through its points in step.
 * With reduced motion it is simply there.
 */
export function Sketch({
  compute,
  width = 480,
  height = 170,
  trace,
}: {
  compute: () => ReadonlyArray<SketchLayer>;
  width?: number;
  height?: number;
  trace: "once" | "hover";
}) {
  const svg = useRef<SVGSVGElement>(null);
  const layers = useMemo(() => {
    const raw = compute();
    const all = raw.flatMap((l) => l.points);
    if (all.length === 0) return [];
    const xs = all.map((p) => p[0]);
    const ys = all.map((p) => p[1]);
    const [xMin, xMax, yMin, yMax] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    // One scale for both axes, so circles stay circles
    const scale = Math.min((width - 36) / Math.max(1e-6, xMax - xMin), (height - 36) / Math.max(1e-6, yMax - yMin));
    return raw.map((layer) => ({
      role: layer.role,
      steps: layer.points.map(([x, y], i) => {
        const sx = width / 2 + (x - (xMin + xMax) / 2) * scale;
        const sy = height / 2 - (y - (yMin + yMax) / 2) * scale;
        return `${i === 0 ? "M" : "L"}${sx.toFixed(1)} ${sy.toFixed(1)}`;
      }),
    }));
  }, [compute, width, height]);

  useEffect(() => {
    const el = svg.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const paths = [...el.querySelectorAll("path")];
    let frame = 0;
    const show = (part: number) =>
      layers.forEach(({ role, steps }, i) => {
        if (role !== "accent") paths[i]?.setAttribute("d", steps.slice(0, Math.max(2, Math.ceil(part * steps.length))).join(""));
      });
    const run = (duration: number) => {
      cancelAnimationFrame(frame);
      const start = performance.now();
      const step = (now: number) => {
        const part = Math.min(1, Math.max(0, now - start) / duration);
        show(part);
        if (part < 1) frame = requestAnimationFrame(step);
      };
      show(0);
      frame = requestAnimationFrame(step);
    };
    const link = trace === "hover" ? el.closest("a") : null;
    const onEnter = (e: PointerEvent) => e.pointerType === "mouse" && run(900);
    link?.addEventListener("pointerenter", onEnter);
    if (trace === "once") run(4800); // under five seconds, so it needs no pause button
    return () => {
      cancelAnimationFrame(frame);
      show(1);
      link?.removeEventListener("pointerenter", onEnter);
    };
  }, [layers, trace]);

  return (
    <svg ref={svg} className="sketch" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {layers.map((l, i) => <path key={i} data-role={l.role} d={l.steps.join("")} />)}
    </svg>
  );
}
