// Draws the geometric views (scene2d, plot2d, scene3d) on canvas. Tabular views (bars, matrix)
// are HTML, see lab/DataFigure.tsx. Labs supply physical coordinates and semantic tones only.

import type { StudioPalette } from "../theme/ThemeProvider";
import type { SemanticTone, ViewDescriptor } from "./types";
import { toRuns, withMinus } from "./typesetText";

export interface CameraAngles3D {
  azimuth: number;
  elevation: number;
}

export type CanvasView = Extract<ViewDescriptor, { kind: "scene2d" | "plot2d" | "scene3d" }>;

type Point = readonly [number, number];
type Range = readonly [number, number];

const BODY_RADIUS = { sm: 3.6, md: 5.4, lg: 8 } as const;
const LINE_WIDTH = { faint: 1.1, normal: 2, strong: 2.8 } as const;

const TONE_KEY: Record<SemanticTone, keyof StudioPalette> = {
  primary: "trajectory",
  secondary: "secondary",
  potential: "potential",
  force: "force",
  reference: "reference",
  neutral: "ink",
  muted: "muted",
};

function niceTickStep(span: number, targetTicks: number): number {
  const raw = Math.max(1e-9, span) / targetTicks;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / pow;
  const nice = norm <= 1.2 ? 1 : norm <= 2.2 ? 2 : norm <= 3.5 ? 2.5 : norm <= 7 ? 5 : 10;
  return nice * pow;
}

/** Widens whichever axis has room to spare, so one unit is the same length along x and y. */
function equalAspect(x: Range, y: Range, plotW: number, plotH: number): { x: Range; y: Range } {
  const perPixel = Math.max((x[1] - x[0]) / plotW, (y[1] - y[0]) / plotH);
  const around = ([a, b]: Range, pixels: number): Range => {
    const mid = (a + b) / 2;
    const half = (perPixel * pixels) / 2;
    return [mid - half, mid + half];
  };
  return { x: around(x, plotW), y: around(y, plotH) };
}

interface Label {
  text: string;
  x: number;
  y: number;
  color: string;
  align: "left" | "right";
}

/** One frame of drawing: holds the context, palette and scale so primitives stay short. */
class Pen {
  private readonly labels: Label[] = [];

  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly width: number,
    readonly height: number,
    readonly palette: StudioPalette,
    readonly scale: number,
  ) {
    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
  }

  tone(tone: SemanticTone): string {
    return this.palette[TONE_KEY[tone]];
  }

  line(points: ReadonlyArray<Point>, color: string, width: number, dashed = false): void {
    if (points.length < 2) return;
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = width * this.scale;
    ctx.setLineDash(dashed ? [5 * this.scale, 5 * this.scale] : []);
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  fill(points: ReadonlyArray<Point>, color: string, opacity = 1): void {
    const { ctx } = this;
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  disc([x, y]: Point, radius: number, color: string, label?: string): void {
    const { ctx } = this;
    const r = radius * this.scale;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (label) this.label(label, x + r + 5, y, this.palette.ink);
  }

  arrow(from: Point, to: Point, color: string, dashed: boolean, label?: string): void {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    if (Math.hypot(dx, dy) < 2) return;
    const angle = Math.atan2(dy, dx);
    const head = 9 * this.scale;
    const barb = (turn: number): Point => [
      to[0] - head * Math.cos(angle + turn),
      to[1] - head * Math.sin(angle + turn),
    ];
    // Stop the shaft inside the head so the tip stays sharp
    const neck: Point = [to[0] - head * 0.7 * Math.cos(angle), to[1] - head * 0.7 * Math.sin(angle)];
    this.line([from, neck], color, 2.1, dashed);
    this.fill([to, barb(-0.38), barb(0.38)], color);
    if (label) {
      const leftward = Math.cos(angle) < -0.3;
      this.label(
        label,
        to[0] + 9 * Math.cos(angle),
        to[1] + 14 * Math.sin(angle),
        color,
        leftward ? "right" : "left",
      );
    }
  }

  label(text: string, x: number, y: number, color: string, align: "left" | "right" = "left"): void {
    this.labels.push({ text, x, y, color, align });
  }

  private setFont(size: number, weight: number): void {
    this.ctx.font = `${weight} ${size * this.scale}px ${this.palette.font}`;
  }

  /** Draws text with real subscripts and returns its width. */
  text(text: string, x: number, y: number, size: number, weight: number, align: "left" | "center" | "right", halo = false): number {
    const { ctx } = this;
    const runs = toRuns(text).map((run) => {
      this.setFont(run.sub ? size * 0.74 : size, weight);
      return { ...run, width: ctx.measureText(run.text).width };
    });
    const total = runs.reduce((sum, r) => sum + r.width, 0);
    let cursor = align === "left" ? x : align === "right" ? x - total : x - total / 2;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (const run of runs) {
      this.setFont(run.sub ? size * 0.74 : size, weight);
      const runY = run.sub ? y + size * 0.3 * this.scale : y;
      if (halo) {
        ctx.strokeStyle = this.palette.surface;
        ctx.lineWidth = 4 * this.scale;
        ctx.strokeText(run.text, cursor, runY);
      }
      ctx.fillText(run.text, cursor, runY);
      cursor += run.width;
    }
    return total;
  }

  /** Places queued labels last: on top of every line, inside the frame, never on each other. */
  flushLabels(): void {
    const size = 12.5;
    const lineHeight = size * 1.35 * this.scale;
    const placed: Array<{ l: number; r: number; y: number }> = [];
    for (const { text, x, y, color, align } of this.labels) {
      this.setFont(size, 600);
      const w = this.ctx.measureText(toRuns(text).map((r) => r.text).join("")).width;
      const wanted = align === "left" ? x : x - w;
      const left = Math.max(8, Math.min(this.width - w - 8, wanted));
      const clampY = (v: number) => Math.max(lineHeight / 2, Math.min(this.height - lineHeight / 2, v));
      const free = (v: number) =>
        placed.every((p) => left > p.r + 3 || left + w < p.l - 3 || Math.abs(v - p.y) >= lineHeight);
      // A label pushed back from the edge would cover its own arrow, so start one line lower
      const nudges = left === wanted ? [0, 1, -1, 2, -2, 3, -3] : [1, -1, 2, -2, 3, -3];
      const options = nudges.map((k) => clampY(y + k * lineHeight));
      const top = options.find(free) ?? options[0]!;
      placed.push({ l: left, r: left + w, y: top });
      this.ctx.fillStyle = color;
      this.text(text, left, top, size, 600, "left", true);
    }
  }
}

function drawAxes(
  pen: Pen,
  domain: { x: Range; y: Range },
  axisLabels: { x: string; y: string } | undefined,
  spatial: boolean,
) {
  const { ctx, width, height, palette, scale } = pen;
  const left = 46 * scale;
  const right = 16 * scale;
  const top = 38 * scale;
  const bottom = 52 * scale;
  const plotW = Math.max(12, width - left - right);
  const plotH = Math.max(12, height - top - bottom);
  const { x, y } = spatial ? equalAspect(domain.x, domain.y, plotW, plotH) : domain;

  const toX = (v: number) => left + ((v - x[0]) / Math.max(1e-9, x[1] - x[0])) * plotW;
  const toY = (v: number) => top + plotH - ((v - y[0]) / Math.max(1e-9, y[1] - y[0])) * plotH;

  const xTick = niceTickStep(x[1] - x[0], Math.max(3, plotW / (76 * scale)));
  const yTick = spatial ? xTick : niceTickStep(y[1] - y[0], Math.max(3, plotH / (64 * scale)));
  const ticks = ([a, b]: Range, step: number) => {
    const out: number[] = [];
    for (let n = Math.ceil(a / step - 1e-9); n * step <= b + 1e-9 * step; n++) out.push(n * step);
    return out;
  };
  const tickText = (v: number) => withMinus(String(Number(v.toPrecision(3))));

  ctx.fillStyle = palette.muted;
  for (const v of ticks(x, xTick)) {
    const zero = Math.abs(v) < 1e-9;
    pen.line([[toX(v), top], [toX(v), top + plotH]], zero ? palette.axis : palette.grid, 1);
    pen.text(tickText(v), toX(v), top + plotH + 13 * scale, 11, 400, "center");
  }
  for (const v of ticks(y, yTick)) {
    const zero = Math.abs(v) < 1e-9;
    pen.line([[left, toY(v)], [left + plotW, toY(v)]], zero ? palette.axis : palette.grid, 1);
    pen.text(tickText(v), left - 8 * scale, toY(v), 11, 400, "right");
  }

  if (axisLabels) {
    ctx.fillStyle = palette.ink;
    pen.text(axisLabels.x, left + plotW / 2, height - 16 * scale, 12.5, 500, "center");
    pen.text(axisLabels.y, left, 20 * scale, 12.5, 500, "left");
  }

  return {
    at: ([px, py]: Point): Point => [toX(px), toY(py)],
    toY,
    left,
    right: left + plotW,
    clipped(draw: () => void) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, plotW, plotH);
      ctx.clip();
      draw();
      ctx.restore();
    },
  };
}

function drawScene2D(pen: Pen, view: Extract<CanvasView, { kind: "scene2d" }>): void {
  const axes = drawAxes(pen, view.domain, view.axisLabels, true);
  axes.clipped(() => {
    for (const item of view.items) {
      const color = pen.tone(item.tone);
      switch (item.type) {
        case "curve": {
          const points = item.points.map(axes.at);
          pen.line(points, color, LINE_WIDTH[item.emphasis ?? "normal"], item.style === "dashed");
          const end = points.at(-1);
          if (item.label && end) pen.label(item.label, end[0] - 4, end[1] - 10, color, "right");
          break;
        }
        case "polygon": {
          if (item.points.length < 3) break;
          const points = item.points.map(axes.at);
          pen.fill(points, color, 0.16);
          pen.line([...points, points[0]!], color, 2);
          break;
        }
        case "vector":
          pen.arrow(axes.at(item.from), axes.at(item.to), color, item.style === "dashed", item.label);
          break;
        case "body":
          pen.disc(axes.at(item.at), BODY_RADIUS[item.size ?? "md"], color, item.label);
          break;
        case "rightAngle": {
          const [ox, oy] = axes.at(item.at);
          const arm = (dir: Point): Point | null => {
            const n = Math.hypot(dir[0], dir[1]);
            const size = 11 * pen.scale;
            return n > 1e-6 ? [(dir[0] / n) * size, (-dir[1] / n) * size] : null;
          };
          const a = arm(item.dirA);
          const b = arm(item.dirB);
          if (a && b) {
            pen.line(
              [
                [ox + a[0], oy + a[1]],
                [ox + a[0] + b[0], oy + a[1] + b[1]],
                [ox + b[0], oy + b[1]],
              ],
              color,
              1.4,
            );
          }
        }
      }
    }
  });
}

function drawPlot2D(pen: Pen, view: Extract<CanvasView, { kind: "plot2d" }>): void {
  const axes = drawAxes(pen, view.domain, view.axisLabels, false);
  axes.clipped(() => {
    for (const rule of view.horizontalRules ?? []) {
      const y = axes.toY(rule.y);
      pen.line([[axes.left, y], [axes.right, y]], pen.tone(rule.tone), 1.5, rule.style === "dashed");
    }
    for (const s of view.series) {
      pen.line(s.points.map(axes.at), pen.tone(s.tone), 2.2, s.style === "dashed");
    }
    for (const m of view.markers ?? []) pen.disc(axes.at(m.at), 5, pen.tone(m.tone));
  });
}

function drawScene3D(pen: Pen, view: Extract<CanvasView, { kind: "scene3d" }>, camera: CameraAngles3D): void {
  const size = (Math.min(pen.width, pen.height) * 0.44) / Math.max(0.1, view.extent);
  const [sinA, cosA] = [Math.sin(camera.azimuth), Math.cos(camera.azimuth)];
  const [sinE, cosE] = [Math.sin(camera.elevation), Math.cos(camera.elevation)];
  const project = ([x, y, z]: readonly [number, number, number]): Point => [
    pen.width / 2 + (-x * sinA + y * cosA) * size,
    pen.height / 2 - (-x * cosA * sinE - y * sinA * sinE + z * cosE) * size,
  ];

  for (const item of view.items) {
    const color = pen.tone(item.tone);
    switch (item.type) {
      case "curve3d": {
        const points = item.points.map(project);
        pen.line(points, color, LINE_WIDTH[item.emphasis ?? "normal"], item.style === "dashed");
        const end = points.at(-1);
        if (item.label && end) pen.label(item.label, end[0] + 6, end[1], color);
        break;
      }
      case "vector3d":
        pen.arrow(project(item.from), project(item.to), color, item.style === "dashed", item.label);
        break;
      case "body3d":
        pen.disc(project(item.at), BODY_RADIUS[item.size ?? "md"], color);
    }
  }
}

export function renderCanvasView(
  ctx: CanvasRenderingContext2D,
  size: { width: number; height: number; scale: number },
  view: CanvasView,
  palette: StudioPalette,
  camera: CameraAngles3D,
): void {
  const pen = new Pen(ctx, size.width, size.height, palette, size.scale);
  if (view.kind === "scene2d") drawScene2D(pen, view);
  else if (view.kind === "plot2d") drawPlot2D(pen, view);
  else drawScene3D(pen, view, camera);
  pen.flushLabels();
}
