import Link from "next/link";
import clsx from "clsx";
import { Crown, Sparkles, Trophy } from "lucide-react";
import { getSeason, ownerName, weekly } from "@/lib/data";
import { fmt } from "@/lib/format";
import type { PlayoffMatchup, PlayoffOddsRow, PlayoffSeed, Playoffs, WrapUp } from "@/lib/types";
import { SectionHeader } from "@/components/ui";
import OwnerAvatar from "@/components/OwnerAvatar";
import FinalSimulator from "./FinalSimulator";
import TriviaQuiz from "./TriviaQuiz";

type Game = { week: number; score: number; won: boolean; playoff: boolean };

/** Every decided game (regular season and winners bracket) an owner played this season. */
function seasonGames(key: string): Game[] {
  const out: Game[] = [];
  for (const w of weekly.weeks) {
    for (const g of w.games) {
      if (g.isConsolation) continue;
      const side = g.home.ownerKey === key ? g.home : g.away.ownerKey === key ? g.away : null;
      if (side) out.push({ week: w.week, score: side.score, won: g.winnerKey === key, playoff: !!g.isPlayoff });
    }
  }
  return out;
}

function avg(xs: number[]) {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

type Row = { label: string; a: string; b: string; better?: "a" | "b" | null };

function taleOfTheTape(a: PlayoffSeed, b: PlayoffSeed, oa?: PlayoffOddsRow, ob?: PlayoffOddsRow): Row[] {
  const ga = seasonGames(a.ownerKey), gb = seasonGames(b.ownerKey);
  const num = (label: string, x: number, y: number, f: (n: number) => string, higher = true): Row => ({
    label, a: f(x), b: f(y), better: x === y ? null : (x > y) === higher ? "a" : "b",
  });
  const po = (g: Game[]) => `${g.filter((x) => x.playoff && x.won).length}-${g.filter((x) => x.playoff && !x.won).length}`;
  const hundo = (g: Game[]) => g.filter((x) => x.score >= 100).length;
  return [
    { label: "Seed", a: `No. ${a.seed}`, b: `No. ${b.seed}`, better: (a.seed ?? 9) < (b.seed ?? 9) ? "a" : "b" },
    { label: "Regular season", a: `${a.wins}-${a.losses}`, b: `${b.wins}-${b.losses}`, better: a.wins === b.wins ? null : a.wins > b.wins ? "a" : "b" },
    { label: "Playoffs this year", a: po(ga), b: po(gb), better: null },
    num("Points per game", avg(ga.map((x) => x.score)), avg(gb.map((x) => x.score)), (n) => fmt(n, 1)),
    num("Last four games", avg(ga.slice(-4).map((x) => x.score)), avg(gb.slice(-4).map((x) => x.score)), (n) => fmt(n, 1)),
    num("Season high", Math.max(...ga.map((x) => x.score)), Math.max(...gb.map((x) => x.score)), (n) => fmt(n)),
    num("Season low", Math.min(...ga.map((x) => x.score)), Math.min(...gb.map((x) => x.score)), (n) => fmt(n)),
    { label: "100-point games", a: `${hundo(ga)} of ${ga.length}`, b: `${hundo(gb)} of ${gb.length}`, better: hundo(ga) / ga.length === hundo(gb) / gb.length ? null : hundo(ga) / ga.length > hundo(gb) / gb.length ? "a" : "b" },
    num("Titles", a.profile.titles.length, b.profile.titles.length, (n) => String(n)),
    { label: "Previous title games", a: a.profile.finals.length ? a.profile.finals.join(", ") : "None", b: b.profile.finals.length ? b.profile.finals.join(", ") : "None", better: null },
    { label: "Career playoff record", a: a.profile.careerPlayoffRecord, b: b.profile.careerPlayoffRecord, better: null },
    ...(oa && ob ? [num("Projected score", oa.projected, ob.projected, (n) => fmt(n, 1)), num("Title odds", oa.title, ob.title, (n) => `${fmt(n, 1)}%`)] : []),
  ];
}

function FaceOffSide({ s, photo, caption, prob, right }: { s: PlayoffSeed; photo?: string; caption?: string; prob: number; right?: boolean }) {
  return (
    <figure className={clsx("min-w-0 flex flex-col", right && "items-end text-right")}>
      <div className={clsx("relative w-full overflow-hidden rounded-2xl border-2 aspect-[4/5] bg-surface-2", prob >= 50 ? "border-gold" : "border-cool/60")}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={`${s.name}`} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center"><OwnerAvatar owner={{ key: s.ownerKey, name: s.name }} logo={s.logo} size={96} /></div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 sm:p-4">
          <div className={clsx("flex items-center gap-2", right && "flex-row-reverse")}>
            <span className={clsx("w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-display text-sm sm:text-base shrink-0", s.seed === 1 ? "bg-gold text-bg" : "bg-white/90 text-bg")}>{s.seed}</span>
            <div className="min-w-0">
              <Link href={`/owners/${s.ownerKey}`} className="block font-display text-2xl sm:text-4xl leading-none text-white hover:text-gold">{s.name}</Link>
              <div className="text-[11px] sm:text-xs text-white/75 truncate mt-1">{s.teamName}</div>
            </div>
          </div>
        </div>
      </div>
      {caption && <figcaption className="text-[11px] sm:text-xs text-muted italic mt-2 leading-snug">{caption}</figcaption>}
    </figure>
  );
}

export default function ChampionshipPreview({ wrap, bracket, final }: { wrap: WrapUp; bracket: Playoffs; final: PlayoffMatchup }) {
  const c = wrap.championship!;
  const seed = (k: string) => bracket.seeds.find((s) => s.ownerKey === k);
  const odds = (k: string) => bracket.odds.find((o) => o.ownerKey === k);
  const a = seed(final.a), b = seed(final.b);
  if (!a || !b) return null;
  const oa = odds(a.ownerKey), ob = odds(b.ownerKey);
  const rows = taleOfTheTape(a, b, oa, ob);
  const facts = wrap.funFacts?.filter((f) => f.at === "championship") ?? [];
  const sa = c.sides[a.ownerKey], sb = c.sides[b.ownerKey];
  const prevMeetings = final.h2h.thisSeason.filter((g) => g.week < final.week);
  const season = getSeason(weekly.year);
  const undercard = (season?.matchups ?? []).filter((m) => m.week === final.week && !([m.home.ownerKey, m.away.ownerKey].includes(a.ownerKey) && [m.home.ownerKey, m.away.ownerKey].includes(b.ownerKey)));
  const undercardLabel = (t: string) => (t === "WINNERS_CONSOLATION_LADDER" ? "Placement game" : "Consolation");

  return (
    <section className="mb-12">
      <div className="text-center mb-6">
        <div className="eyebrow mb-2 inline-flex items-center gap-1.5"><Trophy size={12} /> {weekly.year} Championship · Week {final.week}</div>
        <h2 className="font-display text-3xl sm:text-5xl leading-tight max-w-4xl mx-auto">{c.title}</h2>
      </div>

      <div className="card p-3 sm:p-6 border-gold/40 overflow-hidden">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-6 max-w-3xl mx-auto">
          <FaceOffSide s={a} photo={sa?.photo} caption={sa?.caption} prob={final.aWinProb} />
          <div className="flex flex-col items-center gap-1 self-center -mt-8">
            <Crown className="text-gold" size={22} />
            <div className="font-display text-2xl sm:text-4xl text-gold">VS</div>
          </div>
          <FaceOffSide s={b} photo={sb?.photo} caption={sb?.caption} prob={100 - final.aWinProb} right />
        </div>
        <div className="mt-5 px-1 max-w-3xl mx-auto">
          <div className="flex justify-between text-xs sm:text-sm tabular mb-1.5">
            <span><span className={final.aWinProb >= 50 ? "text-gold font-semibold" : "text-text-2"}>{fmt(final.aWinProb, 0)}%</span> <span className="text-muted">· proj. {fmt(final.aProjected, 1)}</span></span>
            <span className="text-[11px] uppercase tracking-widest text-muted hidden sm:inline">Chance to win the title</span>
            <span><span className="text-muted">proj. {fmt(final.bProjected, 1)} · </span><span className={final.aWinProb < 50 ? "text-gold font-semibold" : "text-text-2"}>{fmt(100 - final.aWinProb, 0)}%</span></span>
          </div>
          <div className="h-3 rounded-full bg-cool/40 overflow-hidden"><div className="h-full bg-gold" style={{ width: `${final.aWinProb}%` }} /></div>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-[11px]">
            <span className="rounded-full border border-border px-2 py-0.5 text-text-2">{final.h2h.wins === final.h2h.losses ? `All-time: tied ${final.h2h.wins}-${final.h2h.losses}` : `All-time: ${a.name} ${final.h2h.wins}-${final.h2h.losses}`}</span>
            <span className="rounded-full border border-border px-2 py-0.5 text-text-2">{final.h2h.playoffWins + final.h2h.playoffLosses ? `Playoffs: ${a.name} ${final.h2h.playoffWins}-${final.h2h.playoffLosses}` : "First playoff meeting"}</span>
            {prevMeetings.map((g) => (
              <span key={g.week} className="rounded-full border border-cool/40 bg-cool/10 text-cool px-2 py-0.5">Week {g.week}: {ownerName(g.winnerKey)} {fmt(Math.max(g.aScore, g.bScore))}–{fmt(Math.min(g.aScore, g.bScore))}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 card p-5 sm:p-7 space-y-4 text-text-2 leading-relaxed text-[15px]">
        {c.intro.map((p, i) => <p key={i}>{p}</p>)}
      </div>

      <div className="mt-10">
        <SectionHeader eyebrow="By the numbers" title="Tale of the tape" sub="Season numbers include the playoffs. The better side of each row is highlighted." />
        <div className="card overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6 py-3 border-b border-border bg-surface-2/50">
            <div className="flex items-center gap-2 min-w-0"><OwnerAvatar owner={{ key: a.ownerKey, name: a.name }} logo={a.logo} size={28} /><span className="font-display text-lg truncate">{a.name}</span></div>
            <div />
            <div className="flex items-center gap-2 justify-end min-w-0"><span className="font-display text-lg truncate">{b.name}</span><OwnerAvatar owner={{ key: b.ownerKey, name: b.name }} logo={b.logo} size={28} /></div>
          </div>
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6 py-2.5 border-b border-border last:border-b-0">
              <div className={clsx("tabular text-sm sm:text-base", r.better === "a" ? "text-gold font-semibold" : "text-text-2")}>{r.a}</div>
              <div className="text-[10px] sm:text-[11px] uppercase tracking-widest text-muted text-center w-28 sm:w-44">{r.label}</div>
              <div className={clsx("tabular text-sm sm:text-base text-right", r.better === "b" ? "text-gold font-semibold" : "text-text-2")}>{r.b}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10 grid lg:grid-cols-2 gap-4">
        {[a, b].map((s) => {
          const side = c.sides[s.ownerKey];
          const players = c.keyPlayers?.[s.ownerKey] ?? [];
          if (!side) return null;
          return (
            <article key={s.ownerKey} className="card p-5 sm:p-6 flex flex-col">
              <div className="flex items-center gap-3">
                <OwnerAvatar owner={{ key: s.ownerKey, name: s.name }} logo={s.logo} size={40} ring={s.ownerKey === (final.aWinProb >= 50 ? final.a : final.b)} />
                <div className="min-w-0">
                  <div className="eyebrow">The case for {s.name}</div>
                  <h3 className="font-display text-xl leading-tight">{side.heading}</h3>
                </div>
              </div>
              {side.quote && (
                <blockquote className="mt-4 border-l-2 border-gold pl-4">
                  <p className="font-display text-lg leading-snug text-text">{side.quote.lines.map((l, i) => <span key={i} className="block">{i === 0 ? "“" : ""}{l}{i === side.quote!.lines.length - 1 ? "”" : ""}</span>)}</p>
                  <footer className="text-xs text-muted mt-1.5">— {side.quote.by}</footer>
                </blockquote>
              )}
              <div className="mt-4 space-y-3 text-sm text-text-2 leading-relaxed">
                {side.text.map((p, i) => <p key={i}>{p}</p>)}
              </div>
              {players.length > 0 && (
                <div className="mt-5 pt-4 border-t border-border">
                  <div className="text-[10px] uppercase tracking-widest text-muted mb-2">Players to watch</div>
                  <ul className="space-y-2">
                    {players.map((p) => (
                      <li key={p.name} className="text-sm leading-snug">
                        <span className="font-semibold text-text">{p.name}</span> <span className="text-muted text-xs">{p.pos} · {p.team}</span>
                        <span className="block text-text-2">{p.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className={clsx("mt-10 grid gap-4 items-start", c.trivia?.length && "xl:grid-cols-2")}>
        {oa && ob && (
          <FinalSimulator a={{ key: a.ownerKey, name: a.name, mu: oa.projected, sd: oa.spread }} b={{ key: b.ownerKey, name: b.name, mu: ob.projected, sd: ob.spread }} modelProb={final.aWinProb} />
        )}
        {c.trivia && c.trivia.length > 0 && <TriviaQuiz questions={c.trivia} />}
      </div>

      {facts.length > 0 && (
        <div className="mt-6 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {facts.map((f) => (
            <aside key={f.title} className="card p-4 sm:p-5 border-gold/30 bg-gold/[0.04]">
              <div className="eyebrow mb-1.5 flex items-center gap-1.5"><Sparkles size={12} /> Fun fact</div>
              <div className="font-display text-lg leading-snug">{f.title}</div>
              <p className="mt-1.5 text-sm text-text-2 leading-relaxed">{f.text}</p>
            </aside>
          ))}
        </div>
      )}

      {c.verdict && (
        <div className="mt-6 card p-5 sm:p-7 border-gold/50 bg-gradient-to-br from-gold/10 to-transparent">
          <div className="eyebrow mb-2 flex items-center gap-1.5"><Crown size={12} /> The pick</div>
          <p className="font-display text-xl sm:text-2xl leading-snug">{c.verdict}</p>
        </div>
      )}

      {undercard.length > 0 && (
        <div className="mt-6 card p-4 sm:p-5">
          <div className="text-[10px] uppercase tracking-widest text-muted mb-3">Also in Week {final.week}</div>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-sm">
            {undercard.map((m) => {
              const third = bracket.thirdPlace?.matchupId === m.id;
              return (
                <li key={m.id} className="flex items-center gap-2 min-w-0">
                  <span className={clsx("text-[10px] uppercase tracking-wider shrink-0", third ? "text-gold" : "text-muted")}>{third ? "Third place" : undercardLabel(m.type)}</span>
                  <span className="truncate text-text-2">{ownerName(m.home.ownerKey)} vs {ownerName(m.away.ownerKey)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
