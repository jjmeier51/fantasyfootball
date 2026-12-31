/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import type { WrappedNotes, WrappedOwner, WrappedPick, WrappedPlayer } from "@/lib/wrapped";

export interface Palette {
  bg: string;
  fg: string;
  ac: string;
  ac2: string;
}

export interface SlideCtx {
  o: WrappedOwner;
  year: number;
  notes: WrappedNotes;
  leagueName: string;
  started: boolean;
  actions: { replay: () => void; share: () => void; close: () => void; shared: boolean };
}

export interface Slide {
  id: string;
  palette: Palette;
  duration: number;
  Component: ComponentType<SlideCtx>;
}

const P = {
  ink: "#08080b",
  paper: "#f6f5ef",
  lime: "#c6ff3d",
  pink: "#ff4fa3",
  violet: "#5b2cff",
  tomato: "#ff4d2e",
  sun: "#ffe14d",
  mint: "#34d399",
};

const i = (n: number): CSSProperties => ({ "--i": n }) as CSSProperties;
const v = (vars: Record<string, string | number>): CSSProperties => vars as CSSProperties;
const num = (n: number, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const ord = (n: number) => {
  const s = ["th", "st", "nd", "rd"], m = n % 100;
  return n + (s[(m - 20) % 10] || s[m] || s[0]);
};
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const firstName = (name: string) => name.split(" ")[0];
const lastName = (name: string) => name.replace(/ (Jr\.|Sr\.|II|III|IV)$/, "").split(" ").slice(1).join(" ") || name;

/** Counts up from zero once the slide is on screen. */
function CountUp({ to, decimals = 0, ms = 1500 }: { to: number; decimals?: number; ms?: number }) {
  const [val, setVal] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    const t0 = performance.now() + 250;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      setVal(to * (1 - Math.pow(1 - k, 4)));
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [to, ms]);
  return <>{num(val, decimals)}</>;
}

function Shot({ p, size, color, gray, className, style }: { p: { name: string; headshot?: string | null }; size: string; color?: string; gray?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <div className={`wr-shot ${gray ? "gray" : ""} ${className ?? ""}`} style={{ ...v({ "--s": size, ...(color ? { "--c": color } : {}) }), ...style }}>
      {p.headshot ? <img src={p.headshot} alt={p.name} draggable={false} /> : <div className="mono">{p.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</div>}
    </div>
  );
}

function Marquee({ text, top, color, reverse }: { text: string; top: string; color?: string; reverse?: boolean }) {
  return (
    <div className="wr-marquee" style={{ top, ...(color ? v({ "--c": color }) : {}), animationDirection: reverse ? "reverse" : "normal" }}>
      {[0, 1, 2, 3].map((k) => <span key={k}>{text}</span>)}
    </div>
  );
}

/* ---------- the slides ---------- */

function Intro({ o, year, leagueName, started }: SlideCtx) {
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-rays" style={{ ...v({ "--c": P.violet }), top: "72%", opacity: 0.75 }} />
        <div className="wr-blob" style={{ left: "-50cqw", top: "-40cqw", ...v({ "--c": P.pink }), opacity: 0.45 }} />
      </div>
      <div className="wr-body" style={{ justifyContent: "center" }}>
        <div className="wr-kicker wr-up" style={i(0)}>{leagueName}</div>
        <div className="wr-big wr-wipe wr-ac" style={{ ...i(1), fontSize: "31cqw", marginTop: "3cqw" }}>WRAP<br />PED</div>
        <div className="wr-up" style={{ ...i(4), display: "flex", alignItems: "center", gap: "3cqw", marginTop: "5cqw" }}>
          <span className="wr-chip alt" style={{ fontSize: "4.4cqw", padding: "1.6cqw 4cqw" }}>{year}</span>
          <span className="wr-h2">{o.teamName}</span>
        </div>
        <p className="wr-p wr-up" style={{ ...i(5), marginTop: "5cqw", maxWidth: "70cqw", opacity: 0.85 }}>
          {o.name}, your season is in. Let&apos;s look at what you did with it.
        </p>
        <div className="wr-spacer" />
        {!started && <div className="wr-hint"><span className="wr-chip alt" style={{ fontSize: "3.6cqw", padding: "2.4cqw 6cqw", letterSpacing: "0.08em" }}>Tap to start</span></div>}
      </div>
    </div>
  );
}

function Points({ o }: SlideCtx) {
  const max = Math.max(...o.games.map((g) => g.score));
  const bottom = o.pfRank > o.teams - 3, top = o.pfRank <= 3;
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-bars">
          {o.games.map((g, k) => <i key={g.week} className={g.won ? "" : "l"} style={{ height: `${(g.score / max) * 100}%`, ...v({ "--i": k }) }} />)}
        </div>
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up" style={i(0)}>This season you scored</div>
        <div className="wr-big wr-up wr-ac" style={{ ...i(1), fontSize: "27cqw", marginTop: "3cqw" }}><CountUp to={o.totalPoints} decimals={2} /></div>
        <div className="wr-h2 wr-up" style={{ ...i(2), marginTop: "2cqw" }}>points in {o.gamesPlayed} games.</div>
        <p className="wr-p wr-up" style={{ ...i(4), marginTop: "5cqw", maxWidth: "76cqw" }}>
          That&apos;s {num(o.ppg, 1)} a week, and <b>{ord(o.pfRank)} of {o.teams}</b> in regular-season scoring.{" "}
          {top ? "Certified wagon." : bottom ? "Somebody has to hold the league up from the bottom." : "Right in the thick of it."}
        </p>
        <div className="wr-small wr-up" style={{ ...i(6), marginTop: "3cqw" }}>Each bar below is a week. Bright bars are wins.</div>
      </div>
    </div>
  );
}

function RecordSlide({ o, notes }: SlideCtx) {
  const reg = o.games.filter((g) => g.regular);
  const open = o.streaks.openedWith;
  const c = o.career;
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <Marquee text={`${o.wins}–${o.losses}`} top="58%" color={P.sun} />
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up" style={i(0)}>Your record</div>
        <div className="wr-big wr-pop" style={{ ...i(1), marginTop: "2cqw" }}>{o.wins}–{o.losses}</div>
        <div className="wr-tiles" style={{ marginTop: "5cqw" }}>
          {reg.map((g, k) => <div key={g.week} className={`wr-tile wr-pop ${g.won ? "w" : ""}`} style={v({ "--i": 3 + k * 0.6 })}>{g.won ? "W" : "L"}</div>)}
        </div>
        <p className="wr-p wr-up" style={{ ...i(13), marginTop: "5cqw" }}>
          {open && open.length >= 3 ? <>You opened <b>{open.won ? `${open.length}-0` : `0-${open.length}`}</b>. </> : null}
          {o.streaks.longestWin <= 1 ? "Your longest win streak was one game." : `Your longest win streak was ${o.streaks.longestWin} games.`}
          {" "}You finished <b>{ord(o.seed)} of {o.teams}</b>.
        </p>
        {c.worstEver && (
          <p className="wr-p wr-up" style={{ ...i(15), marginTop: "3cqw" }}>
            {c.seasons} seasons in this league. By record, this was your worst one.{c.titles.length ? ` From the owner of ${plural(c.titles.length, "title")}.` : ""}
          </p>
        )}
        {c.bestEver && <p className="wr-p wr-up" style={{ ...i(15), marginTop: "3cqw" }}>{c.seasons} seasons in this league. By record, this was your best one.</p>}
        <div className="wr-spacer" />
        {notes.record && <div className="wr-note wr-up" style={i(18)}>{notes.record}</div>}
      </div>
    </div>
  );
}

function Mvp({ o }: SlideCtx) {
  const p = o.mvp!;
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-rings" style={{ top: "38%", ...v({ "--c": P.violet }) }} />
      </div>
      <div className="wr-body" style={{ alignItems: "center", textAlign: "center" }}>
        <div className="wr-kicker wr-up" style={i(0)}>Your MVP</div>
        <Shot p={p} size="62cqw" color={P.violet} className="wr-pop" style={{ ...i(2), marginTop: "6cqw" }} />
        <div className="wr-h1 wr-up" style={{ ...i(5), marginTop: "6cqw" }}>{p.name}</div>
        <div className="wr-up" style={{ ...i(6), marginTop: "3cqw", display: "flex", gap: "2cqw", flexWrap: "wrap", justifyContent: "center" }}>
          <span className="wr-chip">{p.position} · {p.proTeam}</span>
          <span className="wr-chip">{plural(p.starts, "start")}</span>
        </div>
        <div className="wr-spacer" />
        <div className="wr-up" style={{ ...i(8), display: "flex", gap: "6cqw", alignItems: "flex-end" }}>
          <div><div className="wr-stat"><CountUp to={p.points} decimals={1} /></div><div className="wr-small">points for you</div></div>
          {p.best && <div><div className="wr-stat">{num(p.best.points, 1)}</div><div className="wr-small">best game, Week {p.best.week}</div></div>}
        </div>
      </div>
    </div>
  );
}

function TopFive({ o }: SlideCtx) {
  const colors = [P.pink, P.lime, P.violet, P.sun, P.tomato];
  const share = Math.round((100 * o.topPlayers.reduce((a, p) => a + p.points, 0)) / o.totalPoints);
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-blob" style={{ right: "-60cqw", top: "-30cqw", ...v({ "--c": P.violet }) }} />
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up wr-ac" style={i(0)}>Your top five</div>
        <div className="wr-h1 wr-up" style={{ ...i(1), marginTop: "2cqw" }}>The guys who carried you.</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "4.4cqw", marginTop: "7cqw" }}>
          {o.topPlayers.map((p, k) => (
            <div key={p.playerId} className="wr-row wr-left" style={v({ "--i": 3 + k * 1.6 })}>
              <div className="wr-rank" style={{ color: colors[k] }}>{k + 1}</div>
              <Shot p={p} size="19cqw" color={colors[k]} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: "3.4cqw", fontWeight: 600, opacity: 0.8, lineHeight: 1.1 }}>{firstName(p.name)}</div>
                <div className="wr-h2" style={{ fontSize: "6cqw" }}>{lastName(p.name)}</div>
                <div className="wr-small" style={{ marginTop: "0.6cqw" }}>{p.position} · {p.proTeam} · {plural(p.starts, "start")}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="wr-stat" style={{ fontSize: "9.5cqw" }}>{num(p.points, 1)}</div>
                <div className="wr-small">pts</div>
              </div>
            </div>
          ))}
        </div>
        <div className="wr-spacer" />
        <p className="wr-p wr-up" style={i(13)}>Those five scored <b className="wr-ac2">{share}%</b> of your points.</p>
      </div>
    </div>
  );
}

function Injuries({ o, notes }: SlideCtx) {
  const inj = o.injuries;
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <svg className="wr-ecg" style={{ top: "66%" }} viewBox="0 0 400 100" preserveAspectRatio="none">
          <path d="M0 60 H70 l8 -8 l8 8 h14 l8 -44 l10 76 l8 -32 h22 l8 -8 l8 8 H400" />
        </svg>
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up wr-ac" style={i(0)}>The training room</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: "3cqw", marginTop: "2cqw" }}>
          <div className="wr-big wr-up" style={i(1)}><CountUp to={inj.rosterWeeks} /></div>
          <div className="wr-h2 wr-up" style={{ ...i(2), paddingBottom: "2cqw" }}>roster-weeks<br />lost to injury.</div>
        </div>
        <p className="wr-p wr-up" style={{ ...i(4), marginTop: "4cqw" }}>
          {inj.rank === 1 ? <>The <b className="wr-ac">most in the league</b>.</> : inj.rank === o.teams ? <>The <b>fewest in the league</b>.</> : <>{ord(inj.rank)}-most in the league.</>}{" "}
          The average team lost {num(inj.leagueAvg, 0)}. {plural(inj.players, "different player")} of yours were ruled out at some point.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3.4cqw 3cqw", marginTop: "6cqw" }}>
          {inj.worst.slice(0, 4).map((p, k) => (
            <div key={p.playerId} className="wr-row wr-pop" style={{ ...v({ "--i": 6 + k * 1.3 }), gap: "2.6cqw" }}>
              <div style={{ position: "relative" }}>
                <div className="wr-cross">+</div>
                <Shot p={p} size="17cqw" color="#3a1320" gray />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: "3.9cqw", fontWeight: 800, lineHeight: 1.1 }}>{lastName(p.name)}</div>
                <div className="wr-small"><b className="wr-ac2">{plural(p.injuredWeeks, "week")}</b> out</div>
              </div>
            </div>
          ))}
        </div>
        <div className="wr-spacer" />
        {notes.injuries && <div className="wr-note wr-up" style={i(13)}>{notes.injuries}</div>}
      </div>
    </div>
  );
}

function Quarterbacks({ o }: SlideCtx) {
  const qbs = o.quarterbacks.list;
  const colors = [P.tomato, P.violet, P.pink, P.ink, P.mint, P.tomato, P.violet, P.pink];
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-stripes" style={{ ...v({ "--c": "#ffd21f" }), opacity: 0.8 }} />
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up" style={i(0)}>Under center</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: "3cqw", marginTop: "2cqw" }}>
          <div className="wr-big wr-pop wr-ac" style={i(1)}>{qbs.length}</div>
          <div className="wr-h2 wr-up" style={{ ...i(2), paddingBottom: "2cqw" }}>different starting<br />quarterbacks.</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "3.2cqw 2.4cqw", marginTop: "6cqw", justifyContent: "center" }}>
          {qbs.map((p, k) => (
            <div key={p.playerId} className="wr-pop" style={{ ...v({ "--i": 4 + k * 1.5, "--r": `${(k % 2 ? 1 : -1) * 3}deg` }), width: "19.2cqw", textAlign: "center" }}>
              <Shot p={p} size="19.2cqw" color={colors[k]} />
              <div style={{ fontSize: "3.2cqw", fontWeight: 800, marginTop: "1.4cqw", lineHeight: 1.1 }}>{lastName(p.name)}</div>
              <div className="wr-small" style={{ fontSize: "2.8cqw" }}>{plural(p.starts, "start")}</div>
            </div>
          ))}
        </div>
        <div className="wr-spacer" />
        <p className="wr-p wr-up" style={i(16)}>
          {o.quarterbacks.rank === 1 ? <><b>Nobody in the league started more.</b> </> : null}
          {qbs[0] && qbs[0].injuredWeeks >= 4 ? `${qbs[0].name} made ${plural(qbs[0].starts, "start")} and then missed ${plural(qbs[0].injuredWeeks, "week")}.` : `It started with ${qbs[0]?.name}.`}
        </p>
      </div>
    </div>
  );
}

function Churn({ o }: SlideCtx) {
  const best = o.pickups.best;
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-disc" style={{ width: "70cqw", height: "70cqw", right: "-28cqw", top: "-12cqw", ...v({ "--c": P.violet }), animation: "wr-pulse 5s ease-in-out infinite" }} />
        <div className="wr-disc" style={{ width: "40cqw", height: "40cqw", left: "-16cqw", bottom: "8cqw", ...v({ "--c": "#ff86c0" }), animation: "wr-pulse 6s ease-in-out infinite -2s" }} />
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up" style={i(0)}>The revolving door</div>
        <div className="wr-big wr-pop" style={{ ...i(1), marginTop: "2cqw", color: "#fff" }}><CountUp to={o.rosterCount} ms={1100} /></div>
        <div className="wr-h2 wr-up" style={i(2)}>players were on your roster this year.</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3cqw", marginTop: "6cqw" }}>
          {[
            [o.starterCount, "started a game for you"],
            [o.pickups.count, "of those starters weren't your draft picks"],
            [o.kickers, o.kickers === 1 ? "kicker" : "different kickers"],
            [o.defenses, o.defenses === 1 ? "defense" : "different defenses"],
          ].map(([n, label], k) => (
            <div key={k} className="wr-card solid wr-up" style={v({ "--i": 4 + k })}>
              <div className="wr-stat" style={{ fontSize: "15cqw" }}>{n}</div>
              <div className="wr-small" style={{ opacity: 1, marginTop: "1cqw" }}>{label}</div>
            </div>
          ))}
        </div>
        <div className="wr-spacer" />
        {best && (
          <p className="wr-p wr-up" style={i(10)}>
            Your best pickup was <b>{best.name}</b>: {num(best.points, 1)} points in {plural(best.starts, "start")}.{best.position === "K" ? " He's a kicker." : ""}
          </p>
        )}
      </div>
    </div>
  );
}

function PickCard({ p, label, good, idx }: { p: WrappedPick; label: string; good: boolean; idx: number }) {
  return (
    <div className={`wr-card wr-up ${good ? "solid" : ""}`} style={{ ...v({ "--i": idx }), display: "flex", gap: "4cqw", alignItems: "center" }}>
      <Shot p={p} size="25cqw" color={good ? P.mint : "#1d5a45"} gray={!good} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="wr-kicker" style={{ fontSize: "2.7cqw", color: good ? "#0f7a55" : P.sun }}>{label}</div>
        <div className="wr-h2" style={{ fontSize: "5.8cqw", marginTop: "1cqw" }}>{p.name}</div>
        <div className="wr-small" style={{ opacity: 0.85 }}>Round {p.round}, pick {p.overall}</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "1.6cqw", marginTop: "1.6cqw" }}>
          <span className="wr-stat" style={{ fontSize: "12cqw" }}>{num(p.seasonPoints, 1)}</span>
          <span className="wr-small" style={{ opacity: 0.85 }}>points</span>
        </div>
      </div>
    </div>
  );
}

function Draft({ o }: SlideCtx) {
  const { steal, bust } = o.draft;
  const teamHigh = steal && o.draft.picks.every((p) => p.seasonPoints <= steal.seasonPoints);
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <Marquee text="Draft day" top="76%" color={P.mint} />
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up wr-ac" style={i(0)}>Draft day, revisited</div>
        <div className="wr-h1 wr-up" style={{ ...i(1), marginTop: "2cqw" }}>One steal.<br />One you&apos;d like back.</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "3.6cqw", marginTop: "6cqw" }}>
          {steal && <PickCard p={steal} label="Best pick" good idx={3} />}
          {bust && <PickCard p={bust} label="Worst pick" good={false} idx={5} />}
        </div>
        {steal && (
          <p className="wr-p wr-up" style={{ ...i(8), marginTop: "5cqw" }}>
            {teamHigh ? `Your ${ord(steal.round)}-round pick outscored everyone else you drafted.` : `${steal.name} beat his draft slot by ${num(steal.value, 0)} points.`}
          </p>
        )}
      </div>
    </div>
  );
}

function Weeks({ o, notes }: SlideCtx) {
  const hi = o.high, lo = o.low;
  return (
    <div className="wr-slide" style={{ paddingLeft: 0, paddingRight: 0, paddingBottom: 0 }}>
      <div className="wr-body">
        <div style={{ padding: "0 7cqw 6cqw", flex: 1, display: "flex", flexDirection: "column" }}>
          <div className="wr-kicker wr-up" style={i(0)}>Your best week</div>
          <div className="wr-big wr-up" style={{ ...i(1), fontSize: "30cqw", marginTop: "1cqw", color: "#fff" }}><CountUp to={hi.score} decimals={2} ms={1200} /></div>
          <p className="wr-p wr-up" style={{ ...i(2), marginTop: "2cqw" }}>
            Week {hi.week}, {hi.won ? "a win over" : "a loss to"} {hi.oppName}. {ord(hi.leagueRank)} of {hi.leagueSize} in the league that week.
          </p>
          {notes.high && <p className="wr-small wr-up" style={{ ...i(3), marginTop: "2cqw", opacity: 0.9 }}>{notes.high}</p>}
        </div>
        <div className="wr-up" style={{ ...i(5), background: P.ink, color: P.paper, padding: "6cqw 7cqw calc(9cqw + env(safe-area-inset-bottom))", borderRadius: "8cqw 8cqw 0 0", flex: 1, display: "flex", flexDirection: "column" }}>
          <div className="wr-kicker" style={{ color: P.tomato }}>Your worst week</div>
          <div className="wr-big" style={{ fontSize: "30cqw", marginTop: "1cqw" }}>{num(lo.score)}</div>
          <p className="wr-p" style={{ marginTop: "2cqw" }}>
            Week {lo.week}, {lo.won ? "somehow a win over" : "a loss to"} {lo.oppName}.{lo.leagueRank === lo.leagueSize ? " Dead last in the league that week." : ""}
          </p>
          <div className="wr-spacer" />
          <p className="wr-small" style={{ opacity: 0.9 }}>
            Weekly high score: {o.weeklyFirsts ? plural(o.weeklyFirsts, "time") : "never"}. Weekly low score: {o.weeklyLasts ? plural(o.weeklyLasts, "time") : "never"}.
          </p>
        </div>
      </div>
    </div>
  );
}

function Signature({ o }: SlideCtx) {
  const g = o.signatureWin!;
  const others = o.games.filter((x) => x.won && x.week !== g.week);
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-rays" style={{ ...v({ "--c": "#1c2d50" }), top: "30%" }} />
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up wr-ac" style={i(0)}>Your signature win</div>
        <div className="wr-h1 wr-up" style={{ ...i(1), marginTop: "2cqw" }}>Week {g.week}.<br />You beat {g.oppName}.</div>
        <div className="wr-card wr-pop" style={{ ...i(3), marginTop: "7cqw", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div className="wr-small">{o.name}</div>
            <div className="wr-stat wr-ac" style={{ fontSize: "14.5cqw" }}>{num(g.score)}</div>
          </div>
          <div className="wr-small">to</div>
          <div style={{ textAlign: "right" }}>
            <div className="wr-small">{g.oppName}</div>
            <div className="wr-stat" style={{ fontSize: "14.5cqw", opacity: 0.6 }}>{num(g.oppScore)}</div>
          </div>
        </div>
        <p className="wr-p wr-up" style={{ ...i(6), marginTop: "6cqw" }}>
          {g.oppName} finished as the <b>No. {g.oppSeed} seed</b> and averaged {num(g.oppPpg, 1)} a game.
          {g.oppSeasonLow ? <> It was <b className="wr-ac2">the lowest score of {g.oppName}&apos;s season</b>.</> : null}
          {" "}{g.margin <= 5 ? `You won by ${num(g.margin)}.` : ""}
        </p>
        <div className="wr-spacer" />
        {others.length > 0 && (
          <div className="wr-up" style={i(9)}>
            <div className="wr-kicker" style={{ fontSize: "2.7cqw", opacity: 0.75 }}>Your other wins</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2.2cqw", marginTop: "2.6cqw" }}>
              {others.slice(0, 6).map((x) => (
                <div key={x.week} className="wr-card" style={{ padding: "2.8cqw 3.6cqw", borderRadius: "4cqw" }}>
                  <div style={{ fontSize: "3.6cqw", fontWeight: 800 }}>Week {x.week} · {x.oppName}</div>
                  <div className="wr-small">{num(x.score)} to {num(x.oppScore)}{x.consolation ? " · consolation" : ""}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Heartbreak({ o }: SlideCtx) {
  const cl = o.closeLosses.slice(0, 4);
  const total = cl.reduce((a, g) => a + Math.abs(g.margin), 0);
  const reg = cl.filter((g) => g.regular).length;
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-blob" style={{ left: "-40cqw", bottom: "-30cqw", ...v({ "--c": P.tomato }), opacity: 0.4 }} />
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up wr-ac" style={i(0)}>The ones that got away</div>
        <div className="wr-h1 wr-up" style={{ ...i(1), marginTop: "2cqw" }}>{plural(cl.length, "loss").replace("losss", "losses")} by a combined</div>
        <div className="wr-big wr-up wr-ac" style={{ ...i(2), fontSize: "30cqw" }}><CountUp to={total} decimals={2} ms={1300} /></div>
        <div className="wr-h2 wr-up" style={i(3)}>points.</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "2.6cqw", marginTop: "6cqw" }}>
          {cl.map((g, k) => (
            <div key={g.week} className="wr-card wr-left" style={{ ...v({ "--i": 5 + k * 1.4 }), padding: "3.4cqw 4.4cqw", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: "4.2cqw", fontWeight: 800 }}>Week {g.week} vs. {g.oppName}</div>
                <div className="wr-small">{num(g.score)} to {num(g.oppScore)}</div>
              </div>
              <div className="wr-stat wr-ac" style={{ fontSize: "10cqw" }}>−{num(Math.abs(g.margin))}</div>
            </div>
          ))}
        </div>
        <div className="wr-spacer" />
        <p className="wr-p wr-up" style={i(11)}>
          {reg >= 1 ? `Flip the regular-season ones and you're ${o.wins + reg}-${o.losses - reg}. ` : ""}
          {o.nemesis ? `Your nemesis: ${o.nemesis.name}, who went ${o.nemesis.losses}-${o.nemesis.wins} against you.` : ""}
        </p>
      </div>
    </div>
  );
}

function Bench({ o, notes }: SlideCtx) {
  const b = o.bench;
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-rings" style={{ ...v({ "--c": "#d9d6c8" }), top: "30%", left: "80%" }} />
      </div>
      <div className="wr-body">
        <div className="wr-kicker wr-up wr-ac" style={i(0)}>Lineup decisions</div>
        <div className="wr-big wr-up" style={{ ...i(1), marginTop: "2cqw", fontSize: "32cqw" }}><CountUp to={b.efficiency} decimals={1} ms={1300} />%</div>
        <div className="wr-h2 wr-up" style={i(2)}>of your best possible score, every week.</div>
        <div className="wr-up" style={{ ...i(3), marginTop: "5cqw" }}>
          <div className="wr-meter"><i style={{ width: `${b.efficiency}%` }} /></div>
          <div className="wr-small" style={{ display: "flex", justifyContent: "space-between", marginTop: "1.6cqw" }}>
            <span>{num(o.totalPoints)} in your lineup</span>
            <span>{num(b.leftOnBench)} on the bench</span>
          </div>
        </div>
        <p className="wr-p wr-up" style={{ ...i(5), marginTop: "5cqw" }}>
          You left <b>{num(b.leftOnBench)} points</b> on your bench all season,{" "}
          {b.wastedRank === o.teams ? <b className="wr-ac">the fewest in the league</b> : b.wastedRank === 1 ? <b className="wr-ac2">the most in the league</b> : `${ord(b.wastedRank)}-most in the league`}.
        </p>
        {b.worstWeek && b.worstWeek.star && (
          <p className="wr-p wr-up" style={{ ...i(6), marginTop: "3cqw" }}>
            The worst of it: Week {b.worstWeek.week}, when {b.worstWeek.star.name} scored {num(b.worstWeek.star.points, 1)} from your bench.
          </p>
        )}
        <p className="wr-p wr-up" style={{ ...i(7), marginTop: "3cqw" }}>
          {b.costWins ? `A perfect lineup would have flipped ${plural(b.costWins, "loss").replace("losss", "losses")}.` : "A perfect lineup wouldn't have flipped a single loss."}
        </p>
        <div className="wr-spacer" />
        {notes.bench && <div className="wr-note wr-up" style={i(10)}>{notes.bench}</div>}
      </div>
    </div>
  );
}

function Persona({ o, year }: SlideCtx) {
  const words = o.persona.name.split(" ");
  return (
    <div className="wr-slide">
      <div className="wr-art">
        <div className="wr-rays" style={v({ "--c": P.lime })} />
        <div className="wr-blob" style={{ left: "-10cqw", top: "30%", ...v({ "--c": P.violet }), opacity: 0.6 }} />
      </div>
      <div className="wr-body" style={{ justifyContent: "center", alignItems: "center", textAlign: "center" }}>
        <div className="wr-kicker wr-up" style={i(0)}>Your {year} identity</div>
        <div style={{ marginTop: "6cqw" }}>
          {words.map((w, k) => (
            <div key={k} className="wr-big wr-pop" style={{ ...v({ "--i": 6 + k * 2.2 }), fontSize: `${Math.min(33, 150 / w.length)}cqw`, color: k % 2 ? P.pink : P.lime, textTransform: "uppercase" }}>{w}</div>
          ))}
        </div>
        <p className="wr-p wr-up" style={{ ...v({ "--i": 8 + words.length * 2.2 }), marginTop: "7cqw", maxWidth: "78cqw", background: P.ink, padding: "3.4cqw 4.4cqw", borderRadius: "5cqw" }}>{o.persona.why}</p>
        <div className="wr-up" style={{ ...v({ "--i": 10 + words.length * 2.2 }), marginTop: "5cqw" }}>
          <span className="wr-chip">Runner-up: {o.persona.runnerUp}</span>
        </div>
      </div>
    </div>
  );
}

function Summary({ o, year, leagueName, actions }: SlideCtx) {
  const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onPointerUp: (e: React.PointerEvent) => e.stopPropagation() };
  return (
    <div className="wr-slide" style={{ paddingTop: "calc(max(2.6cqw, env(safe-area-inset-top)) + 17cqw)" }}>
      <div className="wr-body">
        <div className="wr-summary wr-pop" style={i(0)}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "relative", zIndex: 1 }}>
            <div>
              <div className="wr-kicker" style={{ fontSize: "2.6cqw" }}>{leagueName} Wrapped {year}</div>
              <div className="wr-h2" style={{ marginTop: "1.6cqw", fontSize: "7cqw" }}>{o.teamName}</div>
            </div>
            {o.mvp && <Shot p={o.mvp} size="20cqw" color="rgba(255,255,255,0.22)" />}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4cqw 5cqw", marginTop: "5cqw", position: "relative", zIndex: 1 }}>
            <div>
              <div className="wr-small" style={{ opacity: 0.85 }}>Top players</div>
              {o.topPlayers.map((p, k) => <div key={p.playerId} style={{ fontSize: "3.5cqw", fontWeight: 700, lineHeight: 1.35, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{k + 1} {p.name}</div>)}
            </div>
            <div>
              <div className="wr-small" style={{ opacity: 0.85 }}>Quarterbacks started</div>
              {o.quarterbacks.list.slice(0, 5).map((p, k) => <div key={p.playerId} style={{ fontSize: "3.5cqw", fontWeight: 700, lineHeight: 1.35 }}>{k + 1} {lastName(p.name)}</div>)}
              {o.quarterbacks.list.length > 5 && <div style={{ fontSize: "3.5cqw", fontWeight: 700, lineHeight: 1.35 }}>+{o.quarterbacks.list.length - 5} more</div>}
            </div>
            <div><div className="wr-small" style={{ opacity: 0.85 }}>Record</div><div className="wr-stat" style={{ fontSize: "13cqw" }}>{o.wins}–{o.losses}</div></div>
            <div><div className="wr-small" style={{ opacity: 0.85 }}>Points scored</div><div className="wr-stat" style={{ fontSize: "13cqw" }}>{num(o.totalPoints, 0)}</div></div>
            <div><div className="wr-small" style={{ opacity: 0.85 }}>Best week</div><div className="wr-stat" style={{ fontSize: "13cqw" }}>{num(o.high.score, 1)}</div></div>
            <div><div className="wr-small" style={{ opacity: 0.85 }}>Weeks lost to injury</div><div className="wr-stat" style={{ fontSize: "13cqw" }}>{o.injuries.rosterWeeks}</div></div>
            <div style={{ gridColumn: "1 / -1" }}>
              <div className="wr-small" style={{ opacity: 0.85 }}>Identity</div>
              <div className="wr-h2" style={{ fontSize: "6.4cqw" }}>{o.persona.name}</div>
            </div>
          </div>
          <div className="wr-small" style={{ marginTop: "4cqw", opacity: 0.9, position: "relative", zIndex: 1 }}>leagueofgangstars.com/wrapped/{o.ownerKey}</div>
        </div>
        <div className="wr-up" style={{ ...i(4), display: "flex", gap: "2.4cqw", marginTop: "5cqw", flexWrap: "wrap" }}>
          <button type="button" className="wr-action" {...stop} onClick={actions.share}>{actions.shared ? "Link copied" : "Share"}</button>
          <button type="button" className="wr-action ghost" {...stop} onClick={actions.replay}>Watch again</button>
          <button type="button" className="wr-action ghost" {...stop} onClick={actions.close}>Done</button>
        </div>
        <div className="wr-spacer" />
        <p className="wr-small wr-up" style={{ ...i(6), fontSize: "2.6cqw" }}>Music: “Protofunk” by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0. Player photos: ESPN.</p>
      </div>
    </div>
  );
}

export function buildSlides(o: WrappedOwner): Slide[] {
  const s: (Slide | false | null | undefined)[] = [
    { id: "intro", palette: { bg: P.ink, fg: P.paper, ac: P.lime, ac2: P.pink }, duration: 6000, Component: Intro },
    { id: "points", palette: { bg: P.violet, fg: "#ffffff", ac: P.lime, ac2: "#ff9be0" }, duration: 8000, Component: Points },
    { id: "record", palette: { bg: P.tomato, fg: "#1a0705", ac: P.sun, ac2: "#1a0705" }, duration: 10000, Component: RecordSlide },
    o.mvp && { id: "mvp", palette: { bg: P.lime, fg: P.ink, ac: P.violet, ac2: P.pink }, duration: 8000, Component: Mvp },
    o.topPlayers.length >= 3 && { id: "top5", palette: { bg: P.ink, fg: P.paper, ac: P.pink, ac2: P.lime }, duration: 9000, Component: TopFive },
    o.injuries.rosterWeeks > 0 && { id: "injuries", palette: { bg: "#1b0a12", fg: "#ffe9ee", ac: "#ff3355", ac2: P.sun }, duration: 10000, Component: Injuries },
    o.quarterbacks.list.length >= 3 && { id: "qbs", palette: { bg: P.sun, fg: "#17120a", ac: P.tomato, ac2: P.violet }, duration: 10000, Component: Quarterbacks },
    { id: "churn", palette: { bg: P.pink, fg: "#1b0420", ac: "#ffffff", ac2: P.violet }, duration: 9000, Component: Churn },
    (o.draft.steal || o.draft.bust) && { id: "draft", palette: { bg: "#0f3d2e", fg: "#eafff3", ac: P.mint, ac2: P.sun }, duration: 9000, Component: Draft },
    { id: "weeks", palette: { bg: "#0aa39a", fg: "#04211f", ac: "#ffffff", ac2: P.sun }, duration: 9000, Component: Weeks },
    o.signatureWin && { id: "signature", palette: { bg: "#101a2e", fg: "#f1f5f9", ac: P.mint, ac2: P.sun }, duration: 9000, Component: Signature },
    o.closeLosses.length > 0 && { id: "heartbreak", palette: { bg: "#19070a", fg: "#ffe3dc", ac: P.tomato, ac2: P.sun }, duration: 10000, Component: Heartbreak },
    { id: "bench", palette: { bg: P.paper, fg: P.ink, ac: P.violet, ac2: P.tomato }, duration: 9000, Component: Bench },
    { id: "persona", palette: { bg: P.ink, fg: P.paper, ac: P.lime, ac2: P.pink }, duration: 9000, Component: Persona },
    { id: "summary", palette: { bg: P.ink, fg: P.paper, ac: P.lime, ac2: P.pink }, duration: 20000, Component: Summary },
  ];
  return s.filter(Boolean) as Slide[];
}

export function slideImages(o: WrappedOwner): string[] {
  const players: (WrappedPlayer | WrappedPick | null)[] = [...o.topPlayers, ...o.quarterbacks.list, ...o.injuries.worst, o.draft.steal, o.draft.bust, o.mvp];
  return [...new Set(players.map((p) => p?.headshot).filter((x): x is string => !!x))];
}
