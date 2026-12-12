import "./bench.css";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  BANDS,
  type BandId,
  PRESETS,
  type PresetId,
  type SignalParams,
  type WindowMode,
  emptyMuted,
  formatClock,
  formatHz,
  formatPeriod,
  formatUv,
  ilfCoverage,
  ilfToSlider,
  initialParams,
  loudestBand,
  sliderToIlf,
  tideWord,
  windowSeconds,
} from "@/lib/eeg";
import {
  drawSpectrum,
  drawTraces,
  layoutLanes,
  type Colors,
  type LaneGeom,
} from "@/lib/draw-scope";

const SPEEDS: { label: string; v: number }[] = [
  { label: "Real time", v: 1 },
  { label: "¼", v: 0.25 },
  { label: "¹⁄₁₀", v: 0.1 },
  { label: "20×", v: 20 },
];

function readColors(el: HTMLElement): Colors {
  const s = getComputedStyle(el);
  const v = (name: string) => s.getPropertyValue(name).trim();
  return {
    panel: v("--color-panel"),
    fg: v("--color-fg"),
    muted: v("--color-muted"),
    faint: v("--color-faint"),
    grid: v("--color-grid"),
    zero: v("--color-zero"),
    accent: v("--color-accent"),
    mix: v("--color-mix"),
    ilf: v("--band-ilf"),
    bands: {
      delta: v("--band-delta"),
      theta: v("--band-theta"),
      alpha: v("--band-alpha"),
      smr: v("--band-smr"),
      beta: v("--band-beta"),
      hibeta: v("--band-hibeta"),
      gamma: v("--band-gamma"),
    },
  };
}

function fitCanvas(canvas: HTMLCanvasElement) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const bw = Math.max(1, Math.round(w * dpr));
  const bh = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

export function Bench() {
  const rootRef = useRef<HTMLDivElement>(null);
  const traceRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef<HTMLElement>(null);
  const tideRef = useRef<HTMLElement>(null);
  const loudRef = useRef<HTMLElement>(null);
  const coverRef = useRef<HTMLParagraphElement>(null);
  const geomRef = useRef<LaneGeom[]>([]);
  const hoverRef = useRef<number | null>(null);
  const blinksRef = useRef<number[]>([]);
  const clockRef = useRef(8.4);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [windowMode, setWindowMode] = useState<WindowMode>("1s");
  const [theme, setTheme] = useState<"scope" | "paper">("scope");
  const [preset, setPreset] = useState<PresetId | null>("diagram");
  const [params, setParams] = useState<SignalParams>(initialParams);
  const live = useRef({ paused, speed, windowMode, params });
  live.current = { paused, speed, windowMode, params };

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) setPaused(true);
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const view = live.current;
      if (!view.paused) clockRef.current += dt * view.speed;
      const t = clockRef.current;
      const win = windowSeconds(view.windowMode, view.params.ilfHz);
      blinksRef.current = blinksRef.current.filter((b) => t - b < win + 1);

      const root = rootRef.current;
      const trace = traceRef.current;
      const spec = specRef.current;
      if (root && trace && spec) {
        const colors = readColors(root);
        const mono = getComputedStyle(root).getPropertyValue("--font-mono").trim() || "monospace";
        const fitted = fitCanvas(trace);
        if (fitted) {
          geomRef.current = drawTraces(
            fitted.ctx,
            fitted.w,
            fitted.h,
            t,
            win,
            view.params,
            blinksRef.current,
            hoverRef.current,
            colors,
            mono,
          );
        }
        const specFit = fitCanvas(spec);
        if (specFit) {
          drawSpectrum(
            specFit.ctx,
            specFit.w,
            specFit.h,
            view.params,
            colors,
            mono,
          );
        }
      }

      acc += dt;
      if (acc > 0.12) {
        acc = 0;
        const loud = loudestBand(t, view.params);
        if (timeRef.current) timeRef.current.textContent = formatClock(t);
        if (tideRef.current) {
          tideRef.current.textContent = `${tideWord(t, view.params.ilfHz)} · ${formatHz(view.params.ilfHz)}`;
        }
        if (loudRef.current) {
          loudRef.current.textContent = `${loud.name} ${formatUv(loud.uv)}`;
        }
        if (coverRef.current) {
          const pct = Math.round(ilfCoverage(win, view.params.ilfHz) * 100);
          coverRef.current.textContent =
            view.windowMode === "ilf"
              ? `One full cycle, ${formatPeriod(view.params.ilfHz)} of brain time. Fast bands pack into ribbons. The amber line is the tide inside the mixture.`
              : `This window shows about ${pct}% of the infra-low swing. Zoom out to one ILF cycle to see the whole tide.`;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON") return;
      e.preventDefault();
      setPaused((p) => !p);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function applyPreset(id: PresetId) {
    const next = PRESETS.find((p) => p.id === id);
    if (!next) return;
    setPreset(id);
    setParams((p) => ({
      ...p,
      amp: { ...next.amp },
      noiseUv: next.noiseUv,
      coupling: next.coupling,
      muted: emptyMuted(),
    }));
  }

  function setAmp(id: BandId | "ilf", value: number) {
    setPreset(null);
    setParams((p) => ({ ...p, amp: { ...p.amp, [id]: value } }));
  }

  function toggleMute(id: BandId | "ilf") {
    setParams((p) => ({
      ...p,
      muted: { ...p.muted, [id]: !p.muted[id] },
    }));
  }

  function onTraceClick(e: MouseEvent<HTMLCanvasElement>) {
    const canvas = traceRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const lanes = geomRef.current.length
      ? geomRef.current
      : layoutLanes(rect.width, rect.height).lanes;
    const hit = lanes.find((lane) => y >= lane.y && y <= lane.y + lane.h);
    if (!hit || hit.id === "mixed") return;
    toggleMute(hit.id as BandId | "ilf");
  }

  const win = windowSeconds(windowMode, params.ilfHz);

  return (
    <div
      ref={rootRef}
      className="bench"
      data-theme={theme === "paper" ? "paper" : "scope"}
    >
      <div className="wrap">
        <header className="mast">
          <div className="brand">
            <svg className="mark" viewBox="0 0 40 40" aria-hidden="true">
              <path
                d="M3 27c4.2 0 4.2-7 8.5-7s4.3 7 8.5 7 4.2-7 8.5-7 4.3 7 8.5 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                opacity="0.45"
              />
              <path
                className="tide"
                d="M3 16c1.2 0 1.2-3.2 2.5-3.2S6.7 16 8 16s1.3-3.2 2.5-3.2S13.2 16 14.5 16s1.3-3.2 2.5-3.2 1.3 3.2 2.5 3.2 1.3-3.2 2.5-3.2S25.7 16 27 16s1.3-3.2 2.5-3.2S32.7 16 34 16s1.3-3.2 2.5-3.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
            <div>
              <p className="kicker">EEG bench</p>
              <h1>Band & Tide</h1>
            </div>
          </div>
          <div className="seg" role="group" aria-label="Chart surface">
            <button
              type="button"
              aria-pressed={theme === "scope"}
              onClick={() => setTheme("scope")}
            >
              Scope
            </button>
            <button
              type="button"
              aria-pressed={theme === "paper"}
              onClick={() => setTheme("paper")}
            >
              Paper
            </button>
          </div>
        </header>

        <div className="shell">
          <aside className="aside order-2 lg:order-1">
            <div className="panel">
              <h2>State</h2>
              <div className="seg" role="group" aria-label="Amplitude preset">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={preset === p.id}
                    title={p.hint}
                    onClick={() => applyPreset(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="panel">
              <h2>Bands</h2>
              <BandSlider
                name="ILF"
                token="--band-ilf"
                on={params.muted.ilf}
                value={params.amp.ilf}
                max={120}
                onToggle={() => toggleMute("ilf")}
                onChange={(v) => setAmp("ilf", v)}
              />
              {BANDS.map((b) => (
                <BandSlider
                  key={b.id}
                  name={b.name}
                  token={b.token}
                  on={params.muted[b.id]}
                  value={params.amp[b.id]}
                  max={100}
                  onToggle={() => toggleMute(b.id)}
                  onChange={(v) => setAmp(b.id, v)}
                />
              ))}
              <p className="fine">
                Click a name to drop that row out of the mixture. Separated
                lanes are scaled so a quiet band is still readable.
              </p>
            </div>

            <div className="panel">
              <h2>Infra-low</h2>
              <div className="field">
                <div className="row">
                  <span>Frequency</span>
                  <span>
                    {formatHz(params.ilfHz)} · {formatPeriod(params.ilfHz)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1000}
                  value={ilfToSlider(params.ilfHz)}
                  aria-label="Infra-low frequency"
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      ilfHz: sliderToIlf(Number(e.target.value)),
                    }))
                  }
                />
                <p className="hint">1 mHz to 0.1 Hz. Clinical ILF sits in this range, far below delta.</p>
              </div>
              <div className="field">
                <div className="row">
                  <span>Tide coupling</span>
                  <span>{Math.round(params.coupling * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(params.coupling * 100)}
                  aria-label="Infra-low coupling to faster bands"
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      coupling: Number(e.target.value) / 100,
                    }))
                  }
                />
                <p className="hint">
                  The slow wave turns faster-band volume up and down.
                </p>
              </div>
              <div className="field">
                <div className="row">
                  <span>1/f floor</span>
                  <span>{formatUv(params.noiseUv)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={0.5}
                  value={params.noiseUv}
                  aria-label="One-over-f noise floor"
                  onChange={(e) =>
                    setParams((p) => ({ ...p, noiseUv: Number(e.target.value) }))
                  }
                />
              </div>
              <div className="checks">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={params.lineNoise}
                    onChange={(e) =>
                      setParams((p) => ({ ...p, lineNoise: e.target.checked }))
                    }
                  />
                  60 Hz line
                </label>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => blinksRef.current.push(clockRef.current)}
                >
                  Add a blink
                </button>
              </div>
              <p className="fine">
                Line noise and blinks are added on the electrode only. They are not a training band, so the rows no longer sum to the mixture.
              </p>
            </div>
          </aside>

          <main className="order-1 min-w-0 lg:order-2">
            <p className="lede">
              Mixed is the electrode. The rows under it are the same voltage, split into bands. Zoom out to one ILF cycle and the fast rhythms pack into ribbons on the slow tide.
            </p>

            <div className="stats">
              <div>
                <span className="k">Brain time</span>
                <strong ref={timeRef}>0:08.4</strong>
              </div>
              <div>
                <span className="k">Window</span>
                <strong>{win >= 10 ? `${win.toFixed(0)} s` : `${win.toFixed(2)} s`}</strong>
              </div>
              <div>
                <span className="k">Tide</span>
                <strong ref={tideRef}>Rising · 0.010 Hz</strong>
              </div>
              <div>
                <span className="k">Loudest</span>
                <strong ref={loudRef}>—</strong>
              </div>
            </div>

            <div className="transport">
              <div className="seg" role="group" aria-label="Time window">
                <button
                  type="button"
                  aria-pressed={windowMode === "1s"}
                  onClick={() => setWindowMode("1s")}
                >
                  1 second
                </button>
                <button
                  type="button"
                  aria-pressed={windowMode === "10s"}
                  onClick={() => setWindowMode("10s")}
                >
                  10 seconds
                </button>
                <button
                  type="button"
                  aria-pressed={windowMode === "ilf"}
                  onClick={() => setWindowMode("ilf")}
                >
                  One ILF cycle
                </button>
              </div>
              <div className="seg" role="group" aria-label="Playback speed">
                {SPEEDS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    aria-pressed={speed === s.v && !paused}
                    onClick={() => {
                      setSpeed(s.v);
                      setPaused(false);
                    }}
                  >
                    {s.label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={paused}
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? "Play" : "Pause"}
                </button>
              </div>
            </div>

            <div
              className="trace-frame"
              role="img"
              aria-label="Mixed electrode trace above separated frequency-band traces, including the infra-low wave."
            >
              <canvas
                ref={traceRef}
                onClick={onTraceClick}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  hoverRef.current = e.clientX - rect.left;
                }}
                onMouseLeave={() => {
                  hoverRef.current = null;
                }}
              />
            </div>
            <div className="spec-frame" role="img" aria-label="Model spectrum on a logarithmic frequency axis.">
              <canvas ref={specRef} />
            </div>
            <p className="note" ref={coverRef}>
              This window shows a sliver of the infra-low swing. Zoom out to one ILF cycle to see the whole tide.
            </p>

            <details className="notes">
              <summary>How this signal is built</summary>
              <p>
                Alpha stays the cleanest sine, but its amplitude waxes and wanes over about one to two seconds, and successive bursts are not the same size in microvolts. Delta and theta are less organized than alpha: more irregular, less sinusoidal, with a wandering period. Gamma is not a steady tone. It arrives as short packets that prefer the trough of the alpha wave, where inhibition briefly lifts, and those packets are stronger while alpha is waxing. A slight chirp inside each packet is secondary. A pink 1/f floor sits under the peaks. The infra-low component, also called ISF (infra-slow fluctuations) and related to SCP (slow cortical potentials), is a slightly skewed tide, not only a sine, and it still turns the faster bands up and down. Zoom to one ILF cycle and the ribbons swell together along that tide. A one-second view still looks almost flat there, which is why frequency-band training and infra-low training are looking at different clocks.
              </p>
              <p>
                60 Hz line noise and a blink are contaminants on the electrode. Filters would not file them under beta or gamma, so they show up in the mixture and the spectrum, not as their own training row.
              </p>
            </details>
            <p className="foot">
              A teaching model of frequency-band and infra-low structure. Not a recording from a person, and not a medical device.
            </p>
          </main>
        </div>
      </div>
    </div>
  );
}

function BandSlider({
  name,
  token,
  on,
  value,
  max,
  onToggle,
  onChange,
}: {
  name: string;
  token: string;
  on: boolean;
  value: number;
  max: number;
  onToggle: () => void;
  onChange: (v: number) => void;
}) {
  return (
    <div className="band-row">
      <button type="button" aria-pressed={!on} onClick={onToggle}>
        <i className="swatch" style={{ background: `var(${token})` }} />
        {name}
      </button>
      <span className="uv">{Math.round(value)}</span>
      <input
        type="range"
        min={0}
        max={max}
        value={value}
        aria-label={`${name} amplitude in microvolts`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
