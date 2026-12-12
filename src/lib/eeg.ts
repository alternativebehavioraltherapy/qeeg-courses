export type BandId =
  | "delta"
  | "theta"
  | "alpha"
  | "smr"
  | "beta"
  | "hibeta"
  | "gamma";

export type WindowMode = "1s" | "10s" | "ilf";
export type PresetId =
  | "diagram"
  | "eyes-closed"
  | "focus"
  | "drowsy"
  | "sleep"
  | "strain";

export interface BandDef {
  id: BandId;
  name: string;
  short: string;
  range: [number, number];
  center: number;
  token: string;
  /** How strongly the infra-low tide swells this band. */
  coupling: number;
  spindleHz: number;
  spindleDepth: number;
  seed: number;
}

export const BANDS: BandDef[] = [
  {
    id: "delta",
    name: "Delta",
    short: "δ",
    range: [1, 4],
    center: 2,
    token: "--band-delta",
    coupling: 0.35,
    spindleHz: 0,
    spindleDepth: 0,
    seed: 1.3,
  },
  {
    id: "theta",
    name: "Theta",
    short: "θ",
    range: [4, 8],
    center: 6,
    token: "--band-theta",
    coupling: 0.8,
    spindleHz: 0.32,
    spindleDepth: 0.38,
    seed: 2.7,
  },
  {
    id: "alpha",
    name: "Alpha",
    short: "α",
    range: [8, 12],
    center: 10,
    token: "--band-alpha",
    coupling: 1,
    spindleHz: 0.85,
    spindleDepth: 0.74,
    seed: 4.1,
  },
  {
    id: "smr",
    name: "SMR",
    short: "SMR",
    range: [12, 15],
    center: 13.5,
    token: "--band-smr",
    coupling: 0.5,
    spindleHz: 0.5,
    spindleDepth: 0.42,
    seed: 5.5,
  },
  {
    id: "beta",
    name: "Beta",
    short: "β",
    range: [15, 20],
    center: 17.5,
    token: "--band-beta",
    coupling: 0.42,
    spindleHz: 0,
    spindleDepth: 0,
    seed: 6.2,
  },
  {
    id: "hibeta",
    name: "High β",
    short: "β2",
    range: [20, 30],
    center: 25,
    token: "--band-hibeta",
    coupling: 0.28,
    spindleHz: 0,
    spindleDepth: 0,
    seed: 7.4,
  },
  {
    id: "gamma",
    name: "Gamma",
    short: "γ",
    range: [30, 45],
    center: 38,
    token: "--band-gamma",
    coupling: 0.22,
    spindleHz: 1.7,
    spindleDepth: 0.58,
    seed: 8.8,
  },
];

export interface Amplitudes {
  ilf: number;
  delta: number;
  theta: number;
  alpha: number;
  smr: number;
  beta: number;
  hibeta: number;
  gamma: number;
}

export interface SignalParams {
  amp: Amplitudes;
  ilfHz: number;
  noiseUv: number;
  coupling: number;
  lineNoise: boolean;
  lineUv: number;
  muted: Record<BandId | "ilf", boolean>;
}

export interface Preset {
  id: PresetId;
  label: string;
  hint: string;
  amp: Amplitudes;
  noiseUv: number;
  coupling: number;
}

export const PRESETS: Preset[] = [
  {
    id: "diagram",
    label: "Diagram",
    hint: "Even weights, the teaching sum",
    amp: {
      ilf: 36,
      delta: 22,
      theta: 18,
      alpha: 24,
      smr: 14,
      beta: 16,
      hibeta: 11,
      gamma: 8,
    },
    noiseUv: 3.5,
    coupling: 0.45,
  },
  {
    id: "eyes-closed",
    label: "Eyes closed",
    hint: "Posterior alpha",
    amp: {
      ilf: 30,
      delta: 12,
      theta: 14,
      alpha: 48,
      smr: 8,
      beta: 10,
      hibeta: 5,
      gamma: 3,
    },
    noiseUv: 5,
    coupling: 0.55,
  },
  {
    id: "focus",
    label: "Focus",
    hint: "SMR and low beta",
    amp: {
      ilf: 22,
      delta: 8,
      theta: 10,
      alpha: 14,
      smr: 26,
      beta: 22,
      hibeta: 8,
      gamma: 5,
    },
    noiseUv: 4,
    coupling: 0.25,
  },
  {
    id: "drowsy",
    label: "Drowsy",
    hint: "Theta forward",
    amp: {
      ilf: 48,
      delta: 28,
      theta: 36,
      alpha: 16,
      smr: 6,
      beta: 6,
      hibeta: 4,
      gamma: 2,
    },
    noiseUv: 6,
    coupling: 0.5,
  },
  {
    id: "sleep",
    label: "Deep sleep",
    hint: "Slow waves",
    amp: {
      ilf: 70,
      delta: 80,
      theta: 22,
      alpha: 6,
      smr: 10,
      beta: 4,
      hibeta: 2,
      gamma: 1,
    },
    noiseUv: 7,
    coupling: 0.3,
  },
  {
    id: "strain",
    label: "Strain",
    hint: "High beta",
    amp: {
      ilf: 26,
      delta: 10,
      theta: 12,
      alpha: 8,
      smr: 6,
      beta: 16,
      hibeta: 32,
      gamma: 9,
    },
    noiseUv: 5,
    coupling: 0.35,
  },
];

export function emptyMuted(): SignalParams["muted"] {
  return {
    ilf: false,
    delta: false,
    theta: false,
    alpha: false,
    smr: false,
    beta: false,
    hibeta: false,
    gamma: false,
  };
}

export function initialParams(): SignalParams {
  const preset = PRESETS[0];
  return {
    amp: { ...preset.amp },
    ilfHz: 0.01,
    noiseUv: preset.noiseUv,
    coupling: preset.coupling,
    lineNoise: false,
    lineUv: 12,
    muted: emptyMuted(),
  };
}

export function windowSeconds(mode: WindowMode, ilfHz: number): number {
  if (mode === "1s") return 1;
  if (mode === "10s") return 10;
  return 1 / Math.max(ilfHz, 0.0001);
}

function fade(f: number): number {
  return f * f * (3 - 2 * f);
}

function hash01(i: number, seed: number): number {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function noise01(t: number, seed: number): number {
  const i = Math.floor(t);
  const f = t - i;
  return hash01(i, seed) + (hash01(i + 1, seed) - hash01(i, seed)) * fade(f);
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function ilfUnit(t: number, hz: number): number {
  const phase = 2 * Math.PI * hz * t;
  const y =
    Math.sin(phase) +
    0.32 * Math.sin(2 * phase + 0.7) +
    0.12 * Math.sin(3 * phase + 0.15);
  return y / 1.28;
}

function wanderPhase(
  t: number,
  center: number,
  seed: number,
  terms: readonly (readonly [number, number, number])[],
): number {
  let p = 2 * Math.PI * center * t + seed;
  for (const [f, amp, ph] of terms) {
    p += (amp / f) * Math.sin(2 * Math.PI * f * t + ph);
  }
  return p;
}

/** Nearly pure 10 Hz, with only a slight drift. */
function alphaPhase(t: number): number {
  return wanderPhase(t, 10, 4.1, [
    [0.031, 0.11, 0.6],
    [0.018, 0.07, 2.1],
  ]);
}

/** Slow spindle in cycles. Monotonic, one wax-and-wane about every 1.3–2.1 s. */
function alphaMod(t: number): number {
  return (
    0.62 * t +
    0.22 * Math.sin(2 * Math.PI * 0.041 * t + 0.5) +
    0.14 * Math.sin(2 * Math.PI * 0.097 * t + 1.8)
  );
}

/** 0 between spindles; successive bursts alternate strong and weak. */
function alphaBurstUnit(t: number): number {
  const u = alphaMod(t);
  const lobe = Math.max(0, Math.sin(2 * Math.PI * u)) ** 1.2;
  const slot = Math.floor(u);
  const h = hash01(slot, 44.2);
  const peak = (slot & 1) === 0 ? 0.82 + 0.18 * h : 0.08 + 0.14 * h;
  return lobe * peak;
}

function alphaEnvUnit(t: number): number {
  return 0.04 + 0.96 * alphaBurstUnit(t);
}

/** Packet half-width in radians of alpha phase. ~68 ms at 10 Hz, centered on the trough. */
const TROUGH_HALF = 2.55;
/** Share of the concurrent alpha envelope that a gamma packet can reach. */
const GAMMA_NEST = 0.46;

function wrapPi(x: number): number {
  const two = Math.PI * 2;
  let y = ((x % two) + two) % two;
  if (y > Math.PI) y -= two;
  return y;
}

/** -1..1 inside the trough window, >1 outside. */
function troughLocal(phase: number): number {
  const psi = wrapPi(phase - 1.5 * Math.PI);
  if (Math.abs(psi) >= TROUGH_HALF) return 2;
  return psi / TROUGH_HALF;
}

function troughGate(local: number): number {
  if (local > 1 || local < -1) return 0;
  return 0.5 + 0.5 * Math.cos(Math.PI * local);
}

function troughIndex(phase: number): number {
  return Math.round(phase / (2 * Math.PI) - 0.75);
}

function troughTime(k: number): number {
  const target = (1.5 + 2 * k) * Math.PI;
  let t = (target - 4.1) / (2 * Math.PI * 10);
  for (let i = 0; i < 3; i++) {
    const p = alphaPhase(t);
    const d = (alphaPhase(t + 1e-4) - p) / 1e-4;
    if (Math.abs(d) < 1) break;
    t -= (p - target) / d;
  }
  return t;
}

function gammaFires(k: number): boolean {
  const wax = alphaBurstUnit(troughTime(k));
  if (wax < 0.07) return false;
  return hash01(k, 8.8) < 0.58 + 0.36 * Math.min(wax, 1);
}

function deltaEnv(t: number): number {
  const slow = noise01(t * 0.27, 1.3);
  const mid = noise01(t * 0.74, 9.1);
  return clamp(0.2 + 0.8 * (0.72 * slow + 0.28 * mid), 0.14, 1);
}

function thetaEnv(t: number): number {
  const n = noise01(t * 0.36, 2.7);
  const slow = 0.72 + 0.28 * Math.sin(2 * Math.PI * 0.22 * t + 0.8);
  return clamp((0.45 + 0.55 * n) * slow, 0.28, 1);
}

function envUnit(t: number, band: BandDef): number {
  if (band.id === "alpha") return alphaEnvUnit(t);
  if (band.id === "delta") return deltaEnv(t);
  if (band.id === "theta") return thetaEnv(t);
  const n1 = noise01(t * 0.33 + 8, band.seed);
  const n2 = noise01(t * 0.85 + 3, band.seed + 17);
  let e = 0.4 + 0.6 * (0.68 * n1 + 0.32 * n2);
  if (band.spindleHz > 0) {
    const s = Math.sin(2 * Math.PI * band.spindleHz * t + band.seed);
    const gate = Math.max(0, s) ** 2;
    e *= 1 - band.spindleDepth + band.spindleDepth * gate;
  }
  return Math.max(0.05, e);
}

function deltaWave(t: number): number {
  const p = wanderPhase(t, 2, 1.3, [
    [0.07, 0.42, 0.4],
    [0.043, 0.28, 1.7],
    [0.12, 0.2, 2.5],
  ]);
  const morph = 0.22 + 0.2 * Math.sin(2 * Math.PI * 0.061 * t + 0.2);
  const y =
    Math.sin(p) + morph * Math.sin(2 * p - 0.55) + 0.1 * Math.sin(3 * p + 0.4);
  return Math.tanh(1.12 * y);
}

function thetaWave(t: number): number {
  const p = wanderPhase(t, 6, 2.7, [
    [0.08, 0.28, 0.5],
    [0.13, 0.15, 1.7],
  ]);
  const lean = 0.1 + 0.05 * Math.sin(2 * Math.PI * 0.07 * t + 0.4);
  const notch = 0.07 * Math.max(0, Math.sin(2 * Math.PI * 0.23 * t + 1.1));
  const y = Math.sin(p) + lean * Math.sin(2 * p + 0.6) + notch * Math.sin(3 * p);
  return y / 1.22;
}

function gammaWave(t: number): number {
  const local = troughLocal(alphaPhase(t));
  if (local > 1) return 0;
  return Math.sin(2 * Math.PI * 38 * t + local * local + 0.25);
}

function bandOsc(t: number, band: BandDef): number {
  if (band.id === "alpha") return Math.sin(alphaPhase(t));
  if (band.id === "delta") return deltaWave(t);
  if (band.id === "theta") return thetaWave(t);
  if (band.id === "gamma") return gammaWave(t);
  const span = band.range[1] - band.range[0];
  const fm = 0.17;
  const beta = (0.2 * span) / fm;
  const phase =
    2 * Math.PI * band.center * t +
    beta * Math.sin(2 * Math.PI * fm * t + band.seed) +
    band.seed;
  return Math.sin(phase);
}

function gainFor(t: number, params: SignalParams, band: BandDef): number {
  if (params.coupling <= 0) return 1;
  const u = ilfUnit(t, params.ilfHz);
  return Math.max(0.12, 1 + params.coupling * band.coupling * u);
}

function gainCeiling(params: SignalParams, band: BandDef): number {
  if (params.coupling <= 0) return 1;
  return Math.max(0.12, 1 + params.coupling * band.coupling * 1.15);
}

function bandById(id: BandId): BandDef {
  const band = BANDS.find((b) => b.id === id);
  if (!band) throw new Error(`missing band ${id}`);
  return band;
}

/** Peak microvolts of a gamma packet at t, before the trough-shaped gate. */
function gammaPeakUv(t: number, params: SignalParams): number {
  const g = params.amp.gamma;
  if (g <= 0 || params.muted.gamma) return 0;
  const wax = alphaBurstUnit(t);
  const gainG = gainFor(t, params, bandById("gamma"));
  const sliderUv = g * gainG * (0.42 + 0.58 * wax);
  let nestUv = 0;
  if (!params.muted.alpha && params.amp.alpha > 0 && wax > 0) {
    nestUv =
      GAMMA_NEST * params.amp.alpha * wax * gainFor(t, params, bandById("alpha"));
  }
  const sliderGain = Math.min(g / 3, 1.35);
  return Math.max(sliderUv, nestUv * sliderGain);
}

function gammaPacketUv(t: number, params: SignalParams): number {
  if (params.amp.gamma <= 0 || params.muted.gamma) return 0;
  const phase = alphaPhase(t);
  const gate = troughGate(troughLocal(phase));
  if (gate <= 0) return 0;
  if (!gammaFires(troughIndex(phase))) return 0;
  return gammaPeakUv(t, params) * gate;
}

function gammaRibbonUv(t: number, dt: number, params: SignalParams): number {
  if (params.muted.gamma || params.amp.gamma <= 0) return 0;
  const kMid = troughIndex(alphaPhase(t));
  const cycles = Math.max(0, Math.ceil((dt * 10) / 2));
  const reach = dt * 0.55 + 0.05;
  let max = 0;
  for (let k = kMid - cycles - 1; k <= kMid + cycles + 1; k++) {
    const tt = troughTime(k);
    if (Math.abs(tt - t) > reach) continue;
    if (!gammaFires(k)) continue;
    max = Math.max(max, gammaPeakUv(tt, params));
  }
  return max;
}

const PINK_N = 16384;
const PINK_SEC = 48;
let pinkTable: Float32Array | null = null;

function getPink(): Float32Array {
  if (pinkTable) return pinkTable;
  const table = new Float32Array(PINK_N);
  const freqs: number[] = [];
  const amps: number[] = [];
  const phases: number[] = [];
  for (let k = 0; k < 22; k++) {
    const f = 0.18 * 1.4 ** k;
    if (f > 80) break;
    freqs.push(f);
    amps.push(1 / Math.sqrt(f));
    phases.push(hash01(k + 3, 9.2) * Math.PI * 2);
  }
  let peak = 1e-9;
  for (let i = 0; i < PINK_N; i++) {
    const t = (i / PINK_N) * PINK_SEC;
    let y = 0;
    for (let k = 0; k < freqs.length; k++) {
      y += amps[k]! * Math.sin(2 * Math.PI * freqs[k]! * t + phases[k]!);
    }
    table[i] = y;
    peak = Math.max(peak, Math.abs(y));
  }
  for (let i = 0; i < PINK_N; i++) table[i] = table[i]! / peak;
  pinkTable = table;
  return table;
}

export function pinkUnit(t: number): number {
  const table = getPink();
  const wrapped = ((t % PINK_SEC) + PINK_SEC) % PINK_SEC;
  const u = (wrapped / PINK_SEC) * PINK_N;
  const i = Math.floor(u);
  const f = u - i;
  return table[i]! * (1 - f) + table[(i + 1) % PINK_N]! * f;
}

export function blinkShape(age: number): number {
  if (age < 0 || age > 0.36) return 0;
  const u = age / 0.36;
  const pos = Math.exp(-(((u - 0.28) / 0.12) ** 2));
  const neg = Math.exp(-(((u - 0.64) / 0.13) ** 2));
  return 1.15 * pos - 0.82 * neg;
}

function blinkAt(t: number, blinks: readonly number[]): number {
  let y = 0;
  for (let i = blinks.length - 1; i >= 0; i--) {
    const age = t - blinks[i]!;
    if (age > 0.4) break;
    if (age >= 0) y += 165 * blinkShape(age);
  }
  return y;
}

export interface Sample {
  ilf: number;
  bands: Record<BandId, number>;
  pink: number;
  line: number;
  blink: number;
  mixed: number;
}

export function bandEnvelope(
  t: number,
  params: SignalParams,
  band: BandDef,
): number {
  if (params.muted[band.id]) return 0;
  if (band.id === "gamma") return gammaPacketUv(t, params);
  return params.amp[band.id] * envUnit(t, band) * gainFor(t, params, band);
}

/** Lane scale in microvolts. Stable across a window so waxing reads as amplitude, not zoom. */
export function bandScaleUv(params: SignalParams, band: BandDef): number {
  const amp = params.amp[band.id];
  const gMax = gainCeiling(params, band);
  if (band.id === "gamma") {
    const sliderGain = Math.min(Math.max(amp, 0) / 3, 1.35);
    const nest = params.muted.alpha
      ? 0
      : params.amp.alpha * gainCeiling(params, bandById("alpha")) * GAMMA_NEST * sliderGain;
    return Math.max(6, Math.max(amp * gMax, nest) * 1.22);
  }
  const envMax = band.id === "alpha" ? 1 : 1.05;
  return Math.max(6, amp * envMax * gMax * 1.12);
}

/** Cycles per pixel past which one sample per column aliases and the trace beats as the window scrolls. */
export const RIBBON_CYCLES = 0.12;

/** Envelope used when a band is too fast to draw cycle by cycle. */
export function bandExtentUv(
  t: number,
  dt: number,
  params: SignalParams,
  band: BandDef,
): number {
  if (band.id === "gamma" && band.center * dt > RIBBON_CYCLES) {
    return gammaRibbonUv(t, dt, params);
  }
  return bandEnvelope(t, params, band);
}

export function sampleAt(
  t: number,
  params: SignalParams,
  blinks: readonly number[] = [],
): Sample {
  const ilf = params.muted.ilf
    ? 0
    : params.amp.ilf * ilfUnit(t, params.ilfHz);

  const bands = {
    delta: 0,
    theta: 0,
    alpha: 0,
    smr: 0,
    beta: 0,
    hibeta: 0,
    gamma: 0,
  } satisfies Record<BandId, number>;

  let sum = 0;
  for (const band of BANDS) {
    const y = params.muted[band.id]
      ? 0
      : bandEnvelope(t, params, band) * bandOsc(t, band);
    bands[band.id] = y;
    sum += y;
  }

  const pink = params.noiseUv * pinkUnit(t);
  const line = params.lineNoise
    ? params.lineUv * Math.sin(2 * Math.PI * 60 * t)
    : 0;
  const blink = blinkAt(t, blinks);
  return { ilf, bands, pink, line, blink, mixed: ilf + sum + pink + line + blink };
}

export interface ColumnExtent {
  min: number;
  max: number;
  guide: number;
  ilf: number;
}

/** Slow components stay as a line; fast ones become a ribbon of their envelope. */
export function mixedColumn(
  t: number,
  dt: number,
  params: SignalParams,
  blinks: readonly number[],
): ColumnExtent {
  let slow = 0;
  let fast = 0;
  const ilfHz = params.ilfHz;
  const ilfAmp = params.muted.ilf ? 0 : params.amp.ilf;
  const ilfNow = ilfAmp * ilfUnit(t, ilfHz);
  if (ilfAmp > 0 && ilfHz * dt > 0.25) fast += ilfAmp * 1.05;
  else slow += ilfNow;

  for (const band of BANDS) {
    const env = bandExtentUv(t, dt, params, band);
    if (env <= 0) continue;
    if (band.center * dt > RIBBON_CYCLES) fast += env;
    else slow += env * bandOsc(t, band);
  }

  if (params.lineNoise) {
    if (60 * dt > 0.25) fast += params.lineUv;
    else slow += params.lineUv * Math.sin(2 * Math.PI * 60 * t);
  }

  if (params.noiseUv > 0) {
    if (dt > 0.012) fast += params.noiseUv * 0.62;
    else slow += params.noiseUv * pinkUnit(t);
  }

  const blink = blinkAt(t, blinks);
  slow += blink;

  return { min: slow - fast, max: slow + fast, guide: slow, ilf: ilfNow };
}

export function spectrumPower(f: number, params: SignalParams): number {
  let p = 0;
  if (params.noiseUv > 0) {
    p += (params.noiseUv * 0.45) ** 2 / Math.max(f, 0.002);
  }
  if (!params.muted.ilf && params.amp.ilf > 0) {
    const sig = Math.max(params.ilfHz * 0.18, 1e-5);
    const z = (f - params.ilfHz) / sig;
    p += params.amp.ilf ** 2 * Math.exp(-0.5 * z * z);
  }
  for (const band of BANDS) {
    if (params.muted[band.id] || params.amp[band.id] <= 0) continue;
    const width = band.range[1] - band.range[0];
    const sig = width / 2.35;
    const meanEnv = 0.7;
    const z = (f - band.center) / sig;
    p += (params.amp[band.id] * meanEnv) ** 2 * Math.exp(-0.5 * z * z);
  }
  if (params.lineNoise) {
    const z = (f - 60) / 0.35;
    p += params.lineUv ** 2 * Math.exp(-0.5 * z * z);
  }
  return p;
}

export function ilfCoverage(windowSec: number, hz: number): number {
  const phi = 2 * Math.PI * hz * windowSec;
  if (phi >= Math.PI) return 1;
  return Math.abs(Math.sin(phi / 2));
}

export function tideWord(t: number, hz: number): string {
  const phase = hz * t - Math.floor(hz * t);
  if (phase < 0.25) return "Rising";
  if (phase < 0.5) return "Crest";
  if (phase < 0.75) return "Falling";
  return "Ebb";
}

export function formatHz(hz: number): string {
  if (hz >= 10) return `${hz.toFixed(0)} Hz`;
  if (hz >= 1) return `${hz.toFixed(2)} Hz`;
  if (hz >= 0.01) return `${hz.toFixed(3)} Hz`;
  return `${(hz * 1000).toFixed(2)} mHz`;
}

export function formatPeriod(hz: number): string {
  const s = 1 / hz;
  if (s < 90) return `${s < 10 ? s.toFixed(1) : s.toFixed(0)} s`;
  if (s < 3600) return `${(s / 60).toFixed(s < 600 ? 1 : 0)} min`;
  return `${(s / 3600).toFixed(1)} h`;
}

export function formatClock(t: number): string {
  const s = Math.max(0, t);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = (s % 60).toFixed(1).padStart(4, "0");
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${sec}`;
  return `${m}:${sec}`;
}

export function formatUv(n: number): string {
  const v = Math.abs(n);
  if (v >= 10) return `${n.toFixed(0)} µV`;
  return `${n.toFixed(1)} µV`;
}

export function sliderToIlf(u: number): number {
  const min = Math.log(0.001);
  const max = Math.log(0.1);
  return Math.exp(min + clamp(u, 0, 1000) / 1000 * (max - min));
}

export function ilfToSlider(hz: number): number {
  const min = Math.log(0.001);
  const max = Math.log(0.1);
  return ((Math.log(clamp(hz, 0.001, 0.1)) - min) / (max - min)) * 1000;
}

export function niceCeil(x: number): number {
  const steps = [
    8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300,
    400, 500, 700, 1000, 1500,
  ];
  for (const s of steps) if (s >= x) return s;
  return Math.ceil(x / 200) * 200;
}

export function expectedMixedPeak(params: SignalParams): number {
  const parts: number[] = [];
  if (!params.muted.ilf) parts.push(params.amp.ilf * 1.08);
  for (const band of BANDS) {
    if (params.muted[band.id]) continue;
    const envMax = band.id === "alpha" ? 1 : 1.05;
    const gMax = 1 + params.coupling * band.coupling * 0.45;
    let peak = params.amp[band.id] * envMax * gMax;
    if (band.id === "gamma" && !params.muted.alpha && params.amp.gamma > 0) {
      const sliderGain = Math.min(params.amp.gamma / 3, 1.35);
      const nest =
        GAMMA_NEST *
        params.amp.alpha *
        (1 + params.coupling * 0.85) *
        sliderGain;
      peak = Math.max(peak, nest);
    }
    parts.push(peak);
  }
  parts.sort((a, b) => b - a);
  let s = 0;
  parts.forEach((p, i) => {
    s += p * (i === 0 ? 1 : 0.42);
  });
  s += params.noiseUv * 0.7;
  if (params.lineNoise) s += params.lineUv * 0.7;
  return Math.max(20, s * 1.2);
}

export function loudestBand(
  t: number,
  params: SignalParams,
): { name: string; uv: number } {
  let name = "—";
  let uv = 0;
  const ilf = params.muted.ilf ? 0 : params.amp.ilf;
  if (ilf > uv) {
    uv = ilf;
    name = "ILF";
  }
  for (const band of BANDS) {
    const e = bandEnvelope(t, params, band);
    if (e > uv) {
      uv = e;
      name = band.name;
    }
  }
  return { name, uv };
}

export function timeStep(windowSec: number): number {
  if (windowSec <= 1.2) return 0.2;
  if (windowSec <= 12) return 1;
  if (windowSec <= 30) return 5;
  if (windowSec <= 90) return 10;
  if (windowSec <= 180) return 30;
  if (windowSec <= 600) return 60;
  if (windowSec <= 1800) return 300;
  return 600;
}
