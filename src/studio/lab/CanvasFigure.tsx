import { useCallback, useEffect, useRef } from "react";
import { useAppearance } from "../../theme/ThemeProvider";
import { renderCanvasView, type CameraAngles3D, type CanvasView } from "../renderDescriptor";
import type { FigureMeta, SubscribeToView } from "./useSimulation";

const ORBIT_KEYS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-12, 0],
  ArrowRight: [12, 0],
  ArrowUp: [0, -12],
  ArrowDown: [0, 12],
};

export function CanvasFigure({
  index,
  meta,
  subscribe,
}: {
  index: number;
  meta: FigureMeta;
  subscribe: SubscribeToView;
}) {
  const { palette } = useAppearance();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<CanvasView | null>(null);
  const cameraRef = useRef<CameraAngles3D>({ azimuth: -0.62, elevation: 0.44 });
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const sizeRef = useRef({ width: 0, height: 0, scale: 1 });

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const size = sizeRef.current;
    if (!canvas || !ctx || !viewRef.current || size.width < 4 || size.height < 4) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(size.width * dpr);
    const h = Math.round(size.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    renderCanvasView(ctx, size, viewRef.current, palette, cameraRef.current);
    ctx.restore();
  }, [palette]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const measure = () => {
      const scale = Number(getComputedStyle(canvas).getPropertyValue("--figure-scale")) || 1;
      sizeRef.current = { width: canvas.clientWidth, height: canvas.clientHeight, scale };
      paint();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    // Labels drawn before Inter arrives would otherwise stay in the fallback font
    document.fonts.addEventListener("loadingdone", paint);
    const unsubscribe = subscribe(index, (view) => {
      if (view.kind !== "scene2d" && view.kind !== "plot2d" && view.kind !== "scene3d") return;
      viewRef.current = view;
      paint();
    });
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", paint);
      unsubscribe();
    };
  }, [index, paint, subscribe]);

  const orbit = (dx: number, dy: number) => {
    const { azimuth, elevation } = cameraRef.current;
    cameraRef.current = {
      azimuth: azimuth - dx * 0.01,
      elevation: Math.max(-1.25, Math.min(1.25, elevation + dy * 0.01)),
    };
    paint();
  };

  const label = `${meta.title}. ${meta.caption}`;
  if (meta.kind !== "scene3d") {
    return <canvas ref={canvasRef} className="figure-canvas" role="img" aria-label={label} />;
  }

  return (
    <canvas
      ref={canvasRef}
      className="figure-canvas"
      data-orbit
      role="img"
      aria-label={`${label}. Use the arrow keys to rotate.`}
      tabIndex={0}
      // Clicking must not take focus: arrow keys keep changing the guided step during a lecture
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        const last = dragRef.current;
        if (!last) return;
        dragRef.current = { x: e.clientX, y: e.clientY };
        orbit(e.clientX - last.x, e.clientY - last.y);
      }}
      onPointerUp={() => (dragRef.current = null)}
      onPointerCancel={() => (dragRef.current = null)}
      onKeyDown={(e) => {
        const move = ORBIT_KEYS[e.key];
        if (!move) return;
        e.preventDefault();
        e.stopPropagation();
        orbit(...move);
      }}
    />
  );
}
