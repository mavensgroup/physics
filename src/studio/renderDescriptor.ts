// Unified Studio Renderer: translates declarative ViewDescriptors into crisp high-DPI
// scientific visuals. Individual labs never call canvas APIs or choose pixel styles.

import type { StudioPalette } from "../theme/ThemeProvider";
import type { SemanticTone, ViewDescriptor } from "./types";

export interface CameraAngles3D {
  azimuth: number;
  elevation: number;
}

const BODY_RADIUS: Record<"sm" | "md" | "lg", number> = {
  sm: 3.6,
  md: 5.4,
  lg: 8.0,
};

const LINE_EMPHASIS: Record<"faint" | "normal" | "strong", number> = {
  faint: 1.1,
  normal: 1.95,
  strong: 2.8,
};

function resolveTone(tone: SemanticTone, palette: StudioPalette): string {
  switch (tone) {
    case "primary":
      return palette.trajectory;
    case "secondary":
      return palette.secondary;
    case "potential":
      return palette.potential;
    case "force":
      return palette.force;
    case "reference":
      return palette.reference;
    case "neutral":
      return palette.ink;
    case "muted":
      return palette.muted;
  }
}

function niceTickStep(span: number, targetTicks = 5): number {
  const raw = Math.max(1e-9, span) / targetTicks;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / pow;
  if (norm <= 1.2) return 1 * pow;
  if (norm <= 2.2) return 2 * pow;
  if (norm <= 3.5) return 2.5 * pow;
  if (norm <= 7.0) return 5 * pow;
  return 10 * pow;
}

interface BoxMapper {
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  plotW: number;
  plotH: number;
  toX: (wx: number) => number;
  toY: (wy: number) => number;
}

function makeBoxMapper(
  width: number,
  height: number,
  xRange: readonly [number, number],
  yRange: readonly [number, number],
  withTicks: boolean,
): BoxMapper {
  const padL = withTicks ? 44 : 28;
  const padR = 24;
  const padT = 24;
  const padB = withTicks ? 32 : 28;
  const plotW = Math.max(12, width - padL - padR);
  const plotH = Math.max(12, height - padT - padB);
  const dx = Math.max(1e-9, xRange[1] - xRange[0]);
  const dy = Math.max(1e-9, yRange[1] - yRange[0]);

  return {
    padL,
    padR,
    padT,
    padB,
    plotW,
    plotH,
    toX: (wx) => padL + ((wx - xRange[0]) / dx) * plotW,
    toY: (wy) => height - padB - ((wy - yRange[0]) / dy) * plotH,
  };
}

function drawUnifiedGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  xRange: readonly [number, number],
  yRange: readonly [number, number],
  palette: StudioPalette,
  axisLabels: { x: string; y: string } | undefined,
  showNumericTicks: boolean,
): BoxMapper {
  const map = makeBoxMapper(width, height, xRange, yRange, showNumericTicks);
  ctx.clearRect(0, 0, width, height);

  const xStep = niceTickStep(xRange[1] - xRange[0]);
  const yStep = niceTickStep(yRange[1] - yRange[0]);

  ctx.save();
  ctx.strokeStyle = palette.grid;
  ctx.fillStyle = palette.muted;
  ctx.lineWidth = 1;
  ctx.font = "500 10.5px ui-monospace, SFMono-Regular, Menlo, monospace";

  const xFirst = Math.ceil(xRange[0] / xStep) * xStep;
  for (let gx = xFirst; gx <= xRange[1] + 1e-9; gx += xStep) {
    const px = map.toX(gx);
    ctx.beginPath();
    ctx.moveTo(px, map.padT);
    ctx.lineTo(px, height - map.padB);
    ctx.stroke();

    if (showNumericTicks) {
      ctx.textAlign = "center";
      const label = Math.abs(gx) < 1e-9 ? "0" : Number(gx.toPrecision(3)).toString();
      ctx.fillText(label, px, height - map.padB + 14);
    }
  }

  const yFirst = Math.ceil(yRange[0] / yStep) * yStep;
  for (let gy = yFirst; gy <= yRange[1] + 1e-9; gy += yStep) {
    const py = map.toY(gy);
    ctx.beginPath();
    ctx.moveTo(map.padL, py);
    ctx.lineTo(width - map.padR, py);
    ctx.stroke();

    if (showNumericTicks) {
      ctx.textAlign = "right";
      const label = Math.abs(gy) < 1e-9 ? "0" : Number(gy.toPrecision(3)).toString();
      ctx.fillText(label, map.padL - 6, py + 3.5);
    }
  }

  // Zero reference axes
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 1.15;
  if (xRange[0] <= 0 && xRange[1] >= 0) {
    const x0 = map.toX(0);
    ctx.beginPath();
    ctx.moveTo(x0, map.padT);
    ctx.lineTo(x0, height - map.padB);
    ctx.stroke();
  }
  if (yRange[0] <= 0 && yRange[1] >= 0) {
    const y0 = map.toY(0);
    ctx.beginPath();
    ctx.moveTo(map.padL, y0);
    ctx.lineTo(width - map.padR, y0);
    ctx.stroke();
  }

  if (axisLabels) {
    ctx.fillStyle = palette.muted;
    ctx.font = "550 11.5px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
    if (axisLabels.x) {
      ctx.textAlign = "right";
      ctx.fillText(axisLabels.x, width - map.padR, height - 8);
    }
    if (axisLabels.y) {
      ctx.textAlign = "left";
      ctx.fillText(axisLabels.y, map.padL, 16);
    }
  }

  ctx.restore();
  return map;
}

function strokeScreenPolyline(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  color: string,
  widthPx: number,
  dashed: boolean,
): void {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = widthPx;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (dashed) ctx.setLineDash([5, 5]);
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();
}

function strokeScreenArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  dashed: boolean,
  label?: string,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.15;
  ctx.lineCap = "round";
  if (dashed) ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.setLineDash([]);
  const ang = Math.atan2(dy, dx);
  const head = 7.5;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = "600 12px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
    ctx.fillText(label, x2 + 9 * Math.cos(ang) - 4, y2 + 9 * Math.sin(ang) + 4);
  }
  ctx.restore();
}

function drawScreenDisc(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  radius: number,
  color: string,
  label?: string,
  labelColor?: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(px, py, radius, 0, Math.PI * 2);
  ctx.fill();
  if (label) {
    ctx.fillStyle = labelColor ?? color;
    ctx.font = "550 11.5px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
    ctx.fillText(label, px + radius + 5, py + 3.5);
  }
  ctx.restore();
}

export function renderViewDescriptor(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  view: ViewDescriptor,
  palette: StudioPalette,
  camera3d: CameraAngles3D,
): void {
  if (view.kind === "scene2d") {
    const map = drawUnifiedGrid(
      ctx,
      width,
      height,
      view.domain.x,
      view.domain.y,
      palette,
      view.axisLabels,
      false,
    );

    // Clip scene geometry inside plotting box
    ctx.save();
    ctx.beginPath();
    ctx.rect(map.padL, map.padT, map.plotW, map.plotH);
    ctx.clip();

    for (const item of view.items) {
      const col = resolveTone(item.tone, palette);
      if (item.type === "curve") {
        const screenPts = item.points.map(([x, y]) => [map.toX(x), map.toY(y)] as const);
        strokeScreenPolyline(
          ctx,
          screenPts,
          col,
          LINE_EMPHASIS[item.emphasis ?? "normal"],
          item.style === "dashed",
        );
        if (item.label && screenPts.length > 0) {
          const end = screenPts[screenPts.length - 1]!;
          ctx.save();
          ctx.fillStyle = col;
          ctx.font = "550 11.5px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
          ctx.textAlign = "right";
          ctx.fillText(item.label, end[0] - 4, end[1] - 6);
          ctx.restore();
        }
      } else if (item.type === "polygon") {
        if (item.points.length >= 3) {
          ctx.save();
          ctx.beginPath();
          item.points.forEach(([wx, wy], i) => {
            const px = map.toX(wx);
            const py = map.toY(wy);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.closePath();
          ctx.globalAlpha = 0.16;
          ctx.fillStyle = col;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      } else if (item.type === "vector") {
        strokeScreenArrow(
          ctx,
          map.toX(item.from[0]),
          map.toY(item.from[1]),
          map.toX(item.to[0]),
          map.toY(item.to[1]),
          col,
          item.style === "dashed",
          item.label,
        );
      } else if (item.type === "body") {
        drawScreenDisc(
          ctx,
          map.toX(item.at[0]),
          map.toY(item.at[1]),
          BODY_RADIUS[item.size ?? "md"],
          col,
          item.label,
          palette.muted,
        );
      } else if (item.type === "rightAngle") {
        const oX = map.toX(item.at[0]);
        const oY = map.toY(item.at[1]);
        const aX = map.toX(item.at[0] + item.dirA[0]) - oX;
        const aY = map.toY(item.at[1] + item.dirA[1]) - oY;
        const bX = map.toX(item.at[0] + item.dirB[0]) - oX;
        const bY = map.toY(item.at[1] + item.dirB[1]) - oY;
        const nA = Math.hypot(aX, aY);
        const nB = Math.hypot(bX, bY);
        if (nA > 1e-3 && nB > 1e-3) {
          const sz = 11;
          const uA: [number, number] = [(aX / nA) * sz, (aY / nA) * sz];
          const uB: [number, number] = [(bX / nB) * sz, (bY / nB) * sz];
          strokeScreenPolyline(
            ctx,
            [
              [oX + uA[0], oY + uA[1]],
              [oX + uA[0] + uB[0], oY + uA[1] + uB[1]],
              [oX + uB[0], oY + uB[1]],
            ],
            col,
            1.45,
            false,
          );
        }
      }
    }
    ctx.restore();
    return;
  }

  if (view.kind === "plot2d") {
    const map = drawUnifiedGrid(
      ctx,
      width,
      height,
      view.domain.x,
      view.domain.y,
      palette,
      view.axisLabels,
      true,
    );

    ctx.save();
    ctx.beginPath();
    ctx.rect(map.padL, map.padT, map.plotW, map.plotH);
    ctx.clip();

    for (const rule of view.horizontalRules ?? []) {
      const py = map.toY(rule.y);
      const col = resolveTone(rule.tone, palette);
      strokeScreenPolyline(
        ctx,
        [
          [map.padL, py],
          [width - map.padR, py],
        ],
        col,
        1.4,
        rule.style === "dashed",
      );
    }

    for (const s of view.series) {
      const col = resolveTone(s.tone, palette);
      const pts = s.points.map(([x, y]) => [map.toX(x), map.toY(y)] as const);
      strokeScreenPolyline(ctx, pts, col, 2.15, s.style === "dashed");
    }

    for (const mk of view.markers ?? []) {
      drawScreenDisc(ctx, map.toX(mk.at[0]), map.toY(mk.at[1]), 4.8, resolveTone(mk.tone, palette));
    }
    ctx.restore();

    // Unified compact legend in top-right when series carry labels
    const named = view.series.filter((s) => Boolean(s.label));
    if (named.length > 0) {
      ctx.save();
      ctx.font = "550 11.5px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
      let cursorX = width - map.padR;
      for (let i = named.length - 1; i >= 0; i--) {
        const s = named[i]!;
        const col = resolveTone(s.tone, palette);
        const text = s.label!;
        const tw = ctx.measureText(text).width;
        ctx.fillStyle = col;
        ctx.textAlign = "right";
        ctx.fillText(text, cursorX, 16);
        strokeScreenPolyline(
          ctx,
          [
            [cursorX - tw - 18, 12],
            [cursorX - tw - 5, 12],
          ],
          col,
          2.2,
          s.style === "dashed",
        );
        cursorX -= tw + 30;
      }
      ctx.restore();
    }
    return;
  }

  if (view.kind === "scene3d") {
    ctx.clearRect(0, 0, width, height);
    const scale = (Math.min(width, height) * 0.41) / Math.max(0.1, view.extent);
    const cx = width * 0.5;
    const cy = height * 0.53;
    const sinAz = Math.sin(camera3d.azimuth);
    const cosAz = Math.cos(camera3d.azimuth);
    const sinEl = Math.sin(camera3d.elevation);
    const cosEl = Math.cos(camera3d.elevation);

    const project = (v: readonly [number, number, number]): [number, number] => {
      const x2 = -v[0] * sinAz + v[1] * cosAz;
      const y2 = -v[0] * cosAz * sinEl - v[1] * sinAz * sinEl + v[2] * cosEl;
      return [cx + x2 * scale, cy - y2 * scale];
    };

    for (const item of view.items) {
      const col = resolveTone(item.tone, palette);
      if (item.type === "curve3d") {
        const pts = item.points.map(project);
        strokeScreenPolyline(
          ctx,
          pts,
          col,
          LINE_EMPHASIS[item.emphasis ?? "normal"],
          item.style === "dashed",
        );
        if (item.label && pts.length > 0) {
          const end = pts[pts.length - 1]!;
          ctx.save();
          ctx.fillStyle = col;
          ctx.font = "550 11.5px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
          ctx.fillText(item.label, end[0] + 6, end[1] + 4);
          ctx.restore();
        }
      } else if (item.type === "vector3d") {
        const p1 = project(item.from);
        const p2 = project(item.to);
        strokeScreenArrow(ctx, p1[0], p1[1], p2[0], p2[1], col, item.style === "dashed", item.label);
      } else if (item.type === "body3d") {
        const p = project(item.at);
        drawScreenDisc(ctx, p[0], p[1], BODY_RADIUS[item.size ?? "md"], col);
      }
    }

    ctx.save();
    ctx.fillStyle = palette.muted;
    ctx.font = "500 11px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("Drag to orbit 3D view", width - 14, height - 12);
    ctx.restore();
    return;
  }

  if (view.kind === "bars") {
    ctx.clearRect(0, 0, width, height);
    const padX = 32;
    const barW = Math.max(40, width - 2 * padX);
    const zeroFrac = (0 - view.range[0]) / Math.max(1e-9, view.range[1] - view.range[0]);
    const zeroX = padX + Math.max(0, Math.min(1, zeroFrac)) * barW;

    // Vertical zero axis
    strokeScreenPolyline(
      ctx,
      [
        [zeroX, 34],
        [zeroX, height - 26],
      ],
      palette.axis,
      1.2,
      true,
    );

    const rowSpan = (height - 64) / Math.max(1, view.bars.length);
    view.bars.forEach((b, idx) => {
      const yMid = 46 + idx * rowSpan + rowSpan * 0.42;
      const col = resolveTone(b.tone, palette);
      const clamped = Math.max(view.range[0], Math.min(view.range[1], b.value));
      const valFrac = (clamped - view.range[0]) / Math.max(1e-9, view.range[1] - view.range[0]);
      const valX = padX + valFrac * barW;

      ctx.save();
      ctx.fillStyle = palette.ink;
      ctx.font = "600 12.5px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
      ctx.fillText(b.label, padX, yMid - 18);

      ctx.fillStyle = col;
      ctx.font = "600 12.5px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "right";
      ctx.fillText(`${b.value.toFixed(4)} ${view.unit}`, width - padX, yMid - 18);
      ctx.restore();

      // Track background + active bar
      strokeScreenPolyline(
        ctx,
        [
          [padX, yMid],
          [width - padX, yMid],
        ],
        palette.grid,
        10,
        false,
      );
      strokeScreenPolyline(
        ctx,
        [
          [zeroX, yMid],
          [valX, yMid],
        ],
        col,
        10,
        false,
      );
      drawScreenDisc(ctx, valX, yMid, 5.2, col);

      if (b.detail) {
        ctx.save();
        ctx.fillStyle = palette.muted;
        ctx.font = "500 11.5px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
        ctx.fillText(b.detail, padX, yMid + 22);
        ctx.restore();
      }
    });
    return;
  }

  // view.kind === "matrix"
  ctx.clearRect(0, 0, width, height);
  const padX = 30;
  ctx.save();
  ctx.fillStyle = palette.muted;
  ctx.font = "550 12px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
  ctx.fillText(view.symbolLatex, padX, 34);

  const boxTop = 50;
  const rowH = 30;
  const matH = view.rows.length * rowH + 14;
  const colW = 78;
  const cols = view.rows[0]?.length ?? 3;
  const matW = cols * colW + 24;

  // Crisp square matrix brackets
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(padX + 10, boxTop);
  ctx.lineTo(padX, boxTop);
  ctx.lineTo(padX, boxTop + matH);
  ctx.lineTo(padX + 10, boxTop + matH);
  ctx.moveTo(padX + matW - 10, boxTop);
  ctx.lineTo(padX + matW, boxTop);
  ctx.lineTo(padX + matW, boxTop + matH);
  ctx.lineTo(padX + matW - 10, boxTop + matH);
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.font = "550 13.5px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "right";
  view.rows.forEach((row, rIdx) => {
    row.forEach((val, cIdx) => {
      const cellX = padX + 12 + (cIdx + 1) * colW - 8;
      const cellY = boxTop + 26 + rIdx * rowH;
      ctx.fillText(val.toFixed(3), cellX, cellY);
    });
  });

  if (view.gauge) {
    const gY = boxTop + matH + 54;
    const gTone: SemanticTone =
      view.gauge.tone === "err" ? "force" : view.gauge.tone === "warn" ? "secondary" : "potential";
    const gCol = resolveTone(gTone, palette);

    ctx.textAlign = "left";
    ctx.fillStyle = palette.ink;
    ctx.font = "600 12.5px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
    ctx.fillText(view.gauge.label, padX, gY - 15);

    ctx.textAlign = "right";
    ctx.fillStyle = gCol;
    ctx.font = "600 12.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(view.gauge.value.toFixed(3), width - padX, gY - 15);

    const barMaxW = Math.max(40, width - 2 * padX);
    const clamped = Math.max(0, Math.min(1, view.gauge.value));
    strokeScreenPolyline(
      ctx,
      [
        [padX, gY],
        [padX + barMaxW, gY],
      ],
      palette.grid,
      9,
      false,
    );
    strokeScreenPolyline(
      ctx,
      [
        [padX, gY],
        [padX + barMaxW * clamped, gY],
      ],
      gCol,
      9,
      false,
    );

    ctx.textAlign = "left";
    ctx.fillStyle = gCol;
    ctx.font = "550 12px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
    ctx.fillText(view.gauge.statusText, padX, gY + 24);
  }
  ctx.restore();
}
