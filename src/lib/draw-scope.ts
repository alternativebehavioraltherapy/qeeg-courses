import {
  BANDS,
  type BandId,
  mixedColumn,
  niceCeil,
  sampleAt,
  spectrumPower,
  timeStep,
  type SignalParams,
  expectedMixedPeak,
  bandExtentUv,
  bandScaleUv,
  RIBBON_CYCLES,
} from "@/lib/eeg";

export interface Colors {
  panel: string;
  fg: string;
  muted: string;
  faint: string;
  grid: string;
  zero: string;
  accent: string;
  mix: string;
  ilf: string;
  bands: Record<BandId, string>;
}

export interface LaneGeom {
  id: string;
  y: number;
  h: number;
  plotL: number;
  plotW: number;
}

function withAlpha(hex: string, a: number): string {
  const h = hex.replace("#", "").trim();
  if (h.length !== 6) return hex;
  const n = Number.parseInt(h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function layoutLanes(
  cssW: number,
  cssH: number,
): { plotL: number; plotR: number; plotW: number; lanes: LaneGeom[] } {
  const narrow = cssW < 560;
  const plotL = narrow ? 52 : 86;
  const plotR = narrow ? 34 : 46;
  const plotW = Math.max(10, cssW - plotL - plotR);
  const ids = ["mixed", "ilf", ...BANDS.map((b) => b.id)];
  const axisH = 16;
  const top = 6;
  const gap = narrow ? 3 : 5;
  const inner = Math.max(40, cssH - top - axisH);
  const weights = ids.map((id) => (id === "mixed" ? 1.7 : 1));
  const unit =
    (inner - gap * (ids.length - 1)) / weights.reduce((a, b) => a + b, 0);
  let y = top;
  const lanes: LaneGeom[] = ids.map((id, i) => {
    const h = unit * weights[i]!;
    const lane = { id, y, h, plotL, plotW };
    y += h + gap;
    return lane;
  });
  return { plotL, plotR, plotW, lanes };
}

function strokePolyline(
  ctx: CanvasRenderingContext2D,
  xs: number[],
  ys: number[],
  color: string,
  width: number,
) {
  if (xs.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(xs[0]!, ys[0]!);
  for (let i = 1; i < xs.length; i++) ctx.lineTo(xs[i]!, ys[i]!);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function fillRibbon(
  ctx: CanvasRenderingContext2D,
  left: number,
  upper: number[],
  lower: number[],
  color: string,
) {
  if (upper.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(left, upper[0]!);
  for (let x = 1; x < upper.length; x++) ctx.lineTo(left + x, upper[x]!);
  for (let x = lower.length - 1; x >= 0; x--) ctx.lineTo(left + x, lower[x]!);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawTraces(
  ctx: CanvasRenderingContext2D,
  cssW: number,
  cssH: number,
  tNow: number,
  windowSec: number,
  params: SignalParams,
  blinks: readonly number[],
  hoverX: number | null,
  colors: Colors,
  mono: string,
): LaneGeom[] {
  const { plotL, plotW, lanes } = layoutLanes(cssW, cssH);
  const narrow = cssW < 560;
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.fillStyle = colors.panel;
  ctx.fillRect(0, 0, cssW, cssH);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const step = timeStep(windowSec);
  const start = tNow - windowSec;
  ctx.font = `500 ${narrow ? 10 : 11}px ${mono}`;
  ctx.textBaseline = "middle";

  const first = lanes[0];
  const last = lanes[lanes.length - 1];
  if (first && last) {
    const plotTop = first.y;
    const plotBot = last.y + last.h;
    for (let g = Math.ceil(start / step) * step; g <= tNow + 1e-9; g += step) {
      const x = plotL + ((g - start) / windowSec) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, plotTop);
      ctx.lineTo(x, plotBot);
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  const blinkInView = blinks.some(
    (b) => tNow - b < windowSec + 0.05 && tNow - b > -0.05,
  );
  const mixedScale = niceCeil(
    expectedMixedPeak(params) + (blinkInView ? 140 : 0),
  );

  for (const lane of lanes) {
    const mid = lane.y + lane.h / 2;
    ctx.beginPath();
    ctx.moveTo(plotL, mid);
    ctx.lineTo(plotL + plotW, mid);
    ctx.strokeStyle = colors.zero;
    ctx.lineWidth = 1;
    ctx.stroke();

    const label = laneLabel(lane.id, narrow);
    const color = laneColor(lane.id, colors);
    ctx.fillStyle = lane.id === "mixed" ? colors.fg : color;
    ctx.textAlign = "left";
    ctx.font = `500 ${narrow ? 10 : 12}px ${mono}`;
    ctx.fillText(label, 8, mid);

    if (lane.id !== "mixed" && isMuted(lane.id, params)) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = colors.faint;
      ctx.textAlign = "right";
      ctx.fillText("off", plotL - 8, mid);
      ctx.globalAlpha = 1;
      continue;
    }

    const dt = windowSec / plotW;
    if (lane.id === "mixed") {
      drawMixed(
        ctx,
        lane,
        tNow,
        windowSec,
        dt,
        params,
        blinks,
        colors,
        mixedScale,
        mono,
        narrow,
      );
    } else if (lane.id === "ilf") {
      drawIlf(ctx, lane, tNow, windowSec, params, colors);
    } else {
      drawBand(ctx, lane, tNow, windowSec, dt, params, colors);
    }
  }

  ctx.font = `400 ${narrow ? 9 : 10}px ${mono}`;
  ctx.fillStyle = colors.faint;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const axisY = cssH - 4;
  const ticks = 4;
  for (let i = 0; i <= ticks; i++) {
    const frac = i / ticks;
    const ago = (1 - frac) * windowSec;
    const label = ago < 0.05 ? "now" : `−${ago >= 10 ? ago.toFixed(0) : ago.toFixed(ago < 1 ? 1 : 0)}s`;
    const x = plotL + frac * plotW;
    ctx.textAlign = i === 0 ? "left" : i === ticks ? "right" : "center";
    ctx.fillText(label, x, axisY);
  }

  if (
    hoverX !== null &&
    hoverX >= plotL &&
    hoverX <= plotL + plotW &&
    first &&
    last
  ) {
    const frac = (hoverX - plotL) / plotW;
    const ht = start + frac * windowSec;
    const yv = sampleAt(ht, params, blinks).mixed;
    ctx.beginPath();
    ctx.moveTo(hoverX, first.y);
    ctx.lineTo(hoverX, last.y + last.h);
    ctx.strokeStyle = withAlpha(colors.fg, 0.35);
    ctx.lineWidth = 1;
    ctx.stroke();
    const ago = tNow - ht;
    const text = `−${ago.toFixed(2)}s  ${yv.toFixed(0)} µV`;
    ctx.font = `500 11px ${mono}`;
    const tw = ctx.measureText(text).width;
    const bx = Math.min(plotL + plotW - tw - 10, Math.max(plotL + 4, hoverX + 8));
    const by = first.y + 6;
    ctx.fillStyle = colors.panel;
    roundRect(ctx, bx - 4, by, tw + 8, 16, 3);
    ctx.fill();
    ctx.strokeStyle = colors.zero;
    ctx.stroke();
    ctx.fillStyle = colors.fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx, by + 8);
  }

  return lanes;
}

function isMuted(id: string, params: SignalParams): boolean {
  if (id === "ilf") return params.muted.ilf;
  if (id === "mixed") return false;
  return params.muted[id as BandId];
}

function laneLabel(id: string, narrow: boolean): string {
  if (id === "mixed") return narrow ? "Mix" : "Mixed";
  if (id === "ilf") return "ILF";
  const band = BANDS.find((b) => b.id === id);
  if (!band) return id;
  return narrow ? band.short : band.name;
}

function laneColor(id: string, colors: Colors): string {
  if (id === "mixed") return colors.mix;
  if (id === "ilf") return colors.ilf;
  return colors.bands[id as BandId] ?? colors.fg;
}

function yMap(mid: number, half: number, scale: number, value: number): number {
  return mid - (value / scale) * half;
}

function drawMixed(
  ctx: CanvasRenderingContext2D,
  lane: LaneGeom,
  tNow: number,
  windowSec: number,
  dt: number,
  params: SignalParams,
  blinks: readonly number[],
  colors: Colors,
  scale: number,
  mono: string,
  narrow: boolean,
) {
  const mid = lane.y + lane.h / 2;
  const half = lane.h / 2 - 3;
  const n = lane.plotW;
  const upper: number[] = [];
  const lower: number[] = [];
  const guide: number[] = [];
  const ilfYs: number[] = [];
  let thick = 0;
  for (let x = 0; x < n; x++) {
    const t = tNow - windowSec + ((x + 0.5) / n) * windowSec;
    const col = mixedColumn(t, dt, params, blinks);
    const y1 = yMap(mid, half, scale, col.max);
    const y2 = yMap(mid, half, scale, col.min);
    upper.push(y1);
    lower.push(y2);
    guide.push(yMap(mid, half, scale, col.guide));
    ilfYs.push(yMap(mid, half, scale, col.ilf));
    thick += Math.abs(y2 - y1);
  }
  const avgThick = thick / n;
  const xs = upper.map((_, i) => lane.plotL + i);
  if (avgThick > 2.4) {
    fillRibbon(ctx, lane.plotL, upper, lower, withAlpha(colors.mix, 0.18));
    strokePolyline(ctx, xs, guide, withAlpha(colors.mix, 0.85), 1.15);
    strokePolyline(ctx, xs, ilfYs, colors.ilf, 1.6);
  } else {
    strokePolyline(ctx, xs, guide, colors.mix, 1.55);
  }

  const bar = Math.min(half - 1, (50 / scale) * half);
  const bx = lane.plotL + 6;
  const by = lane.y + lane.h - 5;
  ctx.strokeStyle = colors.faint;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx, by - Math.max(6, bar));
  ctx.moveTo(bx, by);
  const barSec = windowSec <= 1.2 ? 0.2 : timeStep(windowSec);
  const barPx = Math.min((barSec / windowSec) * lane.plotW, narrow ? 36 : 64);
  ctx.lineTo(bx + barPx, by);
  ctx.stroke();
  if (!narrow) {
    ctx.font = `400 10px ${mono}`;
    ctx.fillStyle = colors.faint;
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText("50 µV", bx + 4, by - Math.max(6, bar) + 9);
  }

  ctx.font = `400 10px ${mono}`;
  ctx.fillStyle = colors.faint;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`±${scale}`, lane.plotL + lane.plotW + 6, mid);
}

function drawIlf(
  ctx: CanvasRenderingContext2D,
  lane: LaneGeom,
  tNow: number,
  windowSec: number,
  params: SignalParams,
  colors: Colors,
) {
  const scale = niceCeil(Math.max(8, params.amp.ilf * 1.25));
  const mid = lane.y + lane.h / 2;
  const half = lane.h / 2 - 3;
  const ys: number[] = [];
  const xs: number[] = [];
  const n = lane.plotW;
  for (let x = 0; x < n; x++) {
    const t = tNow - windowSec + ((x + 0.5) / n) * windowSec;
    const y = sampleAt(t, params).ilf;
    xs.push(lane.plotL + x);
    ys.push(yMap(mid, half, scale, y));
  }
  strokePolyline(ctx, xs, ys, colors.ilf, 1.7);
}

function drawBand(
  ctx: CanvasRenderingContext2D,
  lane: LaneGeom,
  tNow: number,
  windowSec: number,
  dt: number,
  params: SignalParams,
  colors: Colors,
) {
  const band = BANDS.find((b) => b.id === lane.id);
  if (!band) return;
  const color = colors.bands[band.id];
  const unresolved = windowSec === 10 || band.center * dt > RIBBON_CYCLES;
  const n = lane.plotW;
  const mid = lane.y + lane.h / 2;
  const scale = niceCeil(bandScaleUv(params, band));
  const half = lane.h / 2 - 3;

  if (!unresolved) {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let x = 0; x < n; x++) {
      const t = tNow - windowSec + ((x + 0.5) / n) * windowSec;
      xs.push(lane.plotL + x);
      ys.push(yMap(mid, half, scale, sampleAt(t, params).bands[band.id]));
    }
    strokePolyline(ctx, xs, ys, color, 1.45);
  } else {
    const upper: number[] = [];
    const lower: number[] = [];
    for (let x = 0; x < n; x++) {
      const t = tNow - windowSec + ((x + 0.5) / n) * windowSec;
      const env = bandExtentUv(t, dt, params, band);
      upper.push(yMap(mid, half, scale, env));
      lower.push(yMap(mid, half, scale, -env));
    }
    fillRibbon(ctx, lane.plotL, upper, lower, withAlpha(color, 0.28));
    const xs = upper.map((_, i) => lane.plotL + i);
    strokePolyline(ctx, xs, upper, withAlpha(color, 0.9), 1);
    strokePolyline(ctx, xs, lower, withAlpha(color, 0.9), 1);
  }
}

export function drawSpectrum(
  ctx: CanvasRenderingContext2D,
  cssW: number,
  cssH: number,
  params: SignalParams,
  colors: Colors,
  mono: string,
) {
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.fillStyle = colors.panel;
  ctx.fillRect(0, 0, cssW, cssH);
  const narrow = cssW < 560;
  const plotL = narrow ? 36 : 48;
  const plotR = 10;
  const plotT = 16;
  const plotB = cssH - 18;
  const plotW = Math.max(10, cssW - plotL - plotR);
  const plotH = Math.max(10, plotB - plotT);
  const fMin = Math.min(0.0007, params.ilfHz * 0.45);
  const fMax = params.lineNoise ? 72 : 52;

  const xOf = (f: number) => {
    const a = Math.log(fMin);
    const b = Math.log(fMax);
    return plotL + ((Math.log(Math.max(f, fMin)) - a) / (b - a)) * plotW;
  };

  ctx.font = `400 ${narrow ? 9 : 10}px ${mono}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  for (const band of BANDS) {
    const x0 = xOf(band.range[0]);
    const x1 = xOf(band.range[1]);
    ctx.fillStyle = withAlpha(colors.bands[band.id], 0.1);
    ctx.fillRect(x0, plotT, Math.max(1, x1 - x0), plotH);
  }
  if (!params.muted.ilf) {
    const x = xOf(params.ilfHz);
    ctx.fillStyle = withAlpha(colors.ilf, 0.16);
    ctx.fillRect(x - 3, plotT, 6, plotH);
  }

  ctx.fillStyle = colors.faint;
  ctx.textBaseline = "top";
  const decades = [0.001, 0.01, 0.1, 1, 10];
  for (const f of decades) {
    if (f < fMin * 0.9 || f > fMax) continue;
    const x = xOf(f);
    ctx.beginPath();
    ctx.moveTo(x, plotT);
    ctx.lineTo(x, plotB);
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const samples = Math.max(80, Math.floor(plotW));
  const vals: number[] = [];
  let maxLp = -1e9;
  let minLp = 1e9;
  for (let i = 0; i < samples; i++) {
    const u = i / (samples - 1);
    const f = Math.exp(Math.log(fMin) + u * (Math.log(fMax) - Math.log(fMin)));
    const lp = Math.log10(spectrumPower(f, params) + 1e-4);
    vals.push(lp);
    maxLp = Math.max(maxLp, lp);
    minLp = Math.min(minLp, lp);
  }
  const span = Math.max(0.4, maxLp - minLp);
  const yOf = (lp: number) => plotB - ((lp - minLp) / span) * plotH;

  ctx.beginPath();
  ctx.moveTo(plotL, plotB);
  for (let i = 0; i < samples; i++) {
    const x = plotL + (i / (samples - 1)) * plotW;
    ctx.lineTo(x, yOf(vals[i]!));
  }
  ctx.lineTo(plotL + plotW, plotB);
  ctx.closePath();
  ctx.fillStyle = withAlpha(colors.accent, 0.16);
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i < samples; i++) {
    const x = plotL + (i / (samples - 1)) * plotW;
    const y = yOf(vals[i]!);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = colors.faint;
  ctx.textBaseline = "top";
  for (const f of decades) {
    if (f < fMin * 0.9 || f > fMax) continue;
    const x = xOf(f);
    ctx.textAlign = "center";
    const label = f < 0.1 ? `${Math.round(f * 1000)}m` : `${f}`;
    ctx.fillText(label, x, plotB + 3);
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = colors.muted;
  ctx.fillText("log power · log Hz", plotL, 2);
  ctx.textAlign = "right";
  ctx.fillText(
    "bands + 1/f floor",
    plotL + plotW,
    2,
  );
}
