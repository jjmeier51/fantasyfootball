"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Dices, RotateCcw, Zap } from "lucide-react";

type Side = { key: string; name: string; mu: number; sd: number };

function draw(mu: number, sd: number): number {
  // Box-Muller; floor at 40 so a sim never produces a negative fantasy score.
  const u = 1 - Math.random(), v = Math.random();
  return Math.max(40, mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v));
}

/** Click-to-simulate title game using the same score model as the playoff odds. */
export default function FinalSimulator({ a, b, modelProb }: { a: Side; b: Side; modelProb: number }) {
  const [score, setScore] = useState<[number, number] | null>(null);
  const [shown, setShown] = useState<[number, number] | null>(null);
  const [tally, setTally] = useState<[number, number]>([0, 0]);
  const [pick, setPick] = useState<string | null>(null);
  const [biggest, setBiggest] = useState<{ who: string; margin: number } | null>(null);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`log-final-pick-${a.key}-${b.key}`);
      // Reading a saved pick on mount is the point of this effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setPick(saved);
    } catch {}
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [a.key, b.key]);

  const choose = (k: string) => {
    setPick(k);
    try {
      localStorage.setItem(`log-final-pick-${a.key}-${b.key}`, k);
    } catch {}
  };

  const record = (results: [number, number][]) => {
    let wa = 0, wb = 0;
    let big = biggest;
    for (const [x, y] of results) {
      if (x >= y) wa++;
      else wb++;
      const m = Math.abs(x - y);
      if (!big || m > big.margin) big = { who: x >= y ? a.name : b.name, margin: m };
    }
    setTally(([p, q]) => [p + wa, q + wb]);
    setBiggest(big);
  };

  const simOne = () => {
    const s: [number, number] = [draw(a.mu, a.sd), draw(b.mu, b.sd)];
    setScore(s);
    record([s]);
    const start = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 900);
      const e = 1 - Math.pow(1 - k, 3);
      setShown([s[0] * e, s[1] * e]);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
  };

  const simMany = (n: number) => {
    const res: [number, number][] = Array.from({ length: n }, () => [draw(a.mu, a.sd), draw(b.mu, b.sd)]);
    record(res);
    const last = res[res.length - 1];
    setScore(last);
    setShown(last);
  };

  const reset = () => {
    setTally([0, 0]);
    setScore(null);
    setShown(null);
    setBiggest(null);
  };

  const total = tally[0] + tally[1];
  const pctA = total ? (tally[0] / total) * 100 : modelProb;
  const winner = score ? (score[0] >= score[1] ? a.key : b.key) : null;
  const done = !!score && !!shown && shown[0] === score[0] && shown[1] === score[1];

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow mb-1">Interactive</div>
          <h3 className="font-display text-2xl leading-tight">Simulate the championship</h3>
          <p className="text-sm text-text-2 mt-1 max-w-xl">Each click plays the title game once, drawing both scores from each team&apos;s season profile. Run it as often as you like to see how often the upset happens.</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="text-[11px] uppercase tracking-widest text-muted mb-2">Make your pick first</div>
        <div className="grid grid-cols-2 gap-2">
          {[a, b].map((s) => (
            <button key={s.key} type="button" onClick={() => choose(s.key)}
              className={clsx("rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors", pick === s.key ? "border-gold bg-gold/15 text-gold" : "border-border text-text-2 hover:border-gold/60 hover:text-text")}>
              {pick === s.key ? "✓ " : ""}{s.name}
            </button>
          ))}
        </div>
        {pick && (
          <p className="text-xs text-muted mt-2">
            {pick === (modelProb >= 50 ? a.key : b.key)
              ? `Chalk. The model agrees with you ${Math.round(modelProb >= 50 ? modelProb : 100 - modelProb)} percent of the time.`
              : `Bold. The model gives ${pick === a.key ? a.name : b.name} a ${Math.round(pick === a.key ? modelProb : 100 - modelProb)} percent chance.`}
          </p>
        )}
      </div>

      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl bg-surface-2/60 border border-border p-4 sm:p-5">
        {[a, b].map((s, i) => (
          <div key={s.key} className={clsx("min-w-0", i === 1 ? "order-3 text-right" : "order-1")}>
            <div className="text-xs text-muted truncate">{s.name}</div>
            <div className={clsx("font-display tabular text-4xl sm:text-5xl leading-none mt-1 transition-colors", done && winner === s.key ? "text-gold" : "text-text")}>
              {shown ? shown[i].toFixed(2) : "—"}
            </div>
            <div className="text-[11px] text-muted mt-1 tabular">proj. {s.mu.toFixed(1)}</div>
          </div>
        ))}
        <div className="order-2 text-muted text-sm">vs</div>
      </div>
      <div className="h-6 mt-2 text-center text-sm">
        {done && score && (
          <span className="text-text-2">
            <span className="text-gold font-semibold">{winner === a.key ? a.name : b.name}</span> wins by {Math.abs(score[0] - score[1]).toFixed(2)}
            {pick ? (pick === winner ? ". Your pick hits." : ". Your pick loses this one.") : "."}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={simOne} className="inline-flex items-center gap-2 rounded-full bg-gold text-bg font-semibold px-4 py-2 text-sm hover:brightness-110">
          <Dices size={16} /> Play the game
        </button>
        <button type="button" onClick={() => simMany(1000)} className="inline-flex items-center gap-2 rounded-full border border-gold/50 text-gold font-semibold px-4 py-2 text-sm hover:bg-gold/10">
          <Zap size={16} /> Sim 1,000
        </button>
        {total > 0 && (
          <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-full border border-border text-text-2 px-3 py-2 text-sm hover:text-text">
            <RotateCcw size={14} /> Reset
          </button>
        )}
      </div>

      <div className="mt-5">
        <div className="flex justify-between text-xs tabular mb-1">
          <span><span className="font-semibold text-text">{a.name}</span> {total ? `${tally[0].toLocaleString()} wins` : `${Math.round(modelProb)}% model`}</span>
          <span>{total ? `${tally[1].toLocaleString()} wins` : `${Math.round(100 - modelProb)}% model`} <span className="font-semibold text-text">{b.name}</span></span>
        </div>
        <div className="h-3 rounded-full bg-cool/40 overflow-hidden"><div className="h-full bg-gold transition-all duration-500" style={{ width: `${pctA}%` }} /></div>
        <div className="text-[11px] text-muted mt-1.5">
          {total ? `${total.toLocaleString()} games simulated · ${a.name} ${pctA.toFixed(1)}% · ${b.name} ${(100 - pctA).toFixed(1)}%` : "No games simulated yet."}
          {biggest ? ` · Biggest blowout: ${biggest.who} by ${biggest.margin.toFixed(1)}` : ""}
        </div>
      </div>
    </div>
  );
}
