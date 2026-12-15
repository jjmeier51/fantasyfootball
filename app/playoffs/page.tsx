import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, Trophy } from "lucide-react";
import { getBracket, playoffCardVersion, playoffPreview, playoffs, weekly } from "@/lib/data";
import { fmt } from "@/lib/format";
import type { PlayoffMatchup, PlayoffSeed } from "@/lib/types";
import { PageHero, Pill, SectionHeader, StatTile } from "@/components/ui";
import OwnerAvatar from "@/components/OwnerAvatar";
import PlayoffBracket from "@/components/weekly/PlayoffBracket";
import PlayoffOdds from "@/components/weekly/PlayoffOdds";

const description = playoffPreview?.headline ?? "The playoff bracket, seeds, matchups and championship odds.";
const card = `https://www.leagueofgangstars.com/playoffs/preview-card?v=${playoffCardVersion()}`;

export const metadata: Metadata = {
  title: "Playoffs",
  description,
  alternates: { canonical: "https://www.leagueofgangstars.com/playoffs" },
  openGraph: {
    title: `${weekly.year} Playoff Preview`, description, url: "https://www.leagueofgangstars.com/playoffs", type: "article",
    images: [{ url: card, width: 1200, height: 630, type: "image/png", alt: "Playoff Preview" }],
  },
  twitter: { card: "summary_large_image", title: `${weekly.year} Playoff Preview`, description, images: [card] },
};

function ResultStrip({ results }: { results: string }) {
  return (
    <div className="flex gap-0.5" aria-label={`Results ${results}`}>
      {results.split("").map((r, i) => (
        <span key={i} className={clsx("w-3 h-3 rounded-[3px] text-[8px] leading-3 text-center font-bold", r === "W" ? "bg-good/70 text-bg" : r === "L" ? "bg-bad/50 text-bg" : "bg-white/20")}>{r}</span>
      ))}
    </div>
  );
}

function SeedCard({ s, text }: { s: PlayoffSeed; text?: string }) {
  const p = s.profile;
  return (
    <div className="card p-4 sm:p-5 flex flex-col gap-3 min-w-0">
      <div className="flex items-center gap-3">
        <div className={clsx("w-9 h-9 rounded-full flex items-center justify-center font-display text-lg shrink-0", s.seed && s.seed <= 2 ? "bg-gold text-bg" : "bg-surface-2 text-text")}>{s.seed}</div>
        <OwnerAvatar owner={{ key: s.ownerKey, name: s.name }} logo={s.logo} size={40} />
        <div className="min-w-0 flex-1">
          <Link href={`/owners/${s.ownerKey}`} className="block font-display text-xl leading-tight truncate hover:text-gold">{s.name}</Link>
          <div className="text-xs text-muted truncate">{s.teamName}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-display text-2xl tabular leading-none">{s.wins}-{s.losses}</div>
          <div className="text-[11px] text-muted mt-1 tabular">{fmt(s.pointsFor, 1)} PF</div>
        </div>
      </div>
      <ResultStrip results={p.results} />
      <div className="flex flex-wrap gap-1.5">
        <Pill tone="gold">#{p.pfRank} in points</Pill>
        <Pill>{fmt(p.ppg, 1)} per week</Pill>
        <Pill>Last 5: {p.last5}</Pill>
        <Pill>vs playoff teams: {p.vsPlayoffTeams}</Pill>
        {p.high && <Pill tone="good">High {fmt(p.high.score)}</Pill>}
        <Pill tone={p.titles.length ? "gold" : "default"}>{p.titles.length ? `${p.titles.length} title${p.titles.length > 1 ? "s" : ""} (${p.titles.join(", ")})` : "No titles"}</Pill>
        <Pill>Playoffs: {p.careerPlayoffRecord}</Pill>
      </div>
      {text && <p className="text-sm text-text-2 leading-relaxed">{text}</p>}
    </div>
  );
}

function MatchupSide({ s, proj, prob, right }: { s: PlayoffSeed; proj: number; prob: number; right?: boolean }) {
  return (
    <div className={clsx("flex items-center gap-3 min-w-0 flex-1", right && "flex-row-reverse text-right")}>
      <OwnerAvatar owner={{ key: s.ownerKey, name: s.name }} logo={s.logo} size={48} ring={prob >= 50} />
      <div className="min-w-0">
        <div className="text-[11px] text-muted">({s.seed}) {s.wins}-{s.losses}</div>
        <Link href={`/owners/${s.ownerKey}`} className="block font-display text-xl leading-tight truncate hover:text-gold">{s.name}</Link>
        <div className="text-xs text-text-2 tabular">proj. {fmt(proj, 1)}</div>
      </div>
    </div>
  );
}

function MatchupCard({ m, text }: { m: PlayoffMatchup; text?: string }) {
  const seed = (k: string) => playoffs?.seeds.find((s) => s.ownerKey === k);
  const a = seed(m.a)!, b = seed(m.b)!;
  const thisYear = m.h2h.thisSeason.filter((g) => g.week <= weekly.regSeasonWeeks);
  return (
    <article className="card overflow-hidden">
      <div className="px-4 sm:px-5 pt-3 text-[10px] uppercase tracking-widest text-muted">{m.round} · Week {m.week}</div>
      <div className="p-4 sm:p-5 flex items-center gap-3">
        <MatchupSide s={a} proj={m.aProjected} prob={m.aWinProb} />
        <div className="text-muted text-sm shrink-0">vs</div>
        <MatchupSide s={b} proj={m.bProjected} prob={100 - m.aWinProb} right />
      </div>
      <div className="px-4 sm:px-5">
        <div className="flex justify-between text-[11px] tabular mb-1">
          <span className={m.aWinProb >= 50 ? "text-gold font-semibold" : "text-text-2"}>{fmt(m.aWinProb, 0)}%</span>
          <span className={m.aWinProb < 50 ? "text-gold font-semibold" : "text-text-2"}>{fmt(100 - m.aWinProb, 0)}%</span>
        </div>
        <div className="h-2 rounded-full bg-cool/40 overflow-hidden"><div className="h-full bg-gold" style={{ width: `${m.aWinProb}%` }} /></div>
      </div>
      <div className="px-4 sm:px-5 py-3 flex flex-wrap gap-1.5">
        <Pill>All-time: {a.name} {m.h2h.wins}-{m.h2h.losses}</Pill>
        {(m.h2h.playoffWins > 0 || m.h2h.playoffLosses > 0) && <Pill>Playoffs: {a.name} {m.h2h.playoffWins}-{m.h2h.playoffLosses}</Pill>}
        {thisYear.map((g) => (
          <Pill key={g.week} tone="cool">Week {g.week}: {g.winnerKey === m.a ? a.name : b.name} {fmt(Math.max(g.aScore, g.bScore))}–{fmt(Math.min(g.aScore, g.bScore))}</Pill>
        ))}
      </div>
      {text && <p className="px-4 sm:px-5 pb-5 text-sm text-text-2 leading-relaxed border-t border-border pt-4">{text}</p>}
    </article>
  );
}

export default function PlayoffsPage() {
  if (!playoffs) {
    return <PageHero eyebrow={`${weekly.year} season`} title="Playoffs" sub="The bracket is set once the regular season ends." />;
  }
  const pv = playoffPreview;
  const preBracket = getBracket(weekly.regSeasonWeeks) ?? playoffs;
  const started = playoffs.rounds.some((r) => r.games.some((g) => g.decided));
  const fav = preBracket.odds[0];
  const firstRound = preBracket.matchups.filter((m) => m.week === weekly.regSeasonWeeks + 1);
  const byes = playoffs.rounds[0]?.byes ?? [];
  const champPick = pv ? playoffs.seeds.find((s) => s.ownerKey === pv.predictions.champion) : undefined;
  return (
    <div>
      <PageHero eyebrow={`${weekly.year} Playoffs · ${started ? "Bracket" : "Preview"}`} title={pv?.headline ?? `${weekly.year} Playoffs`} sub={pv?.dek}>
        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
          <Link href="/wrap-up" className="inline-flex items-center gap-1.5 text-gold hover:underline">Latest Wrap Up <ArrowRight size={14} /></Link>
          <Link href="/standings" className="inline-flex items-center gap-1.5 text-gold hover:underline">Final standings <ArrowRight size={14} /></Link>
        </div>
      </PageHero>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <StatTile label="Field" value={`${playoffs.teamCount} teams`} sub={`Weeks ${playoffs.rounds[0]?.week}–${playoffs.rounds[playoffs.rounds.length - 1]?.week}`} />
        <StatTile label="Byes" value={byes.map((b) => b.name).join(" & ") || "None"} sub="Seeds 1 and 2" />
        <StatTile label="Favorite" value={playoffs.champion ? playoffs.champion.name : fav?.name ?? "—"} sub={playoffs.champion ? "Champion" : `${fmt(fav?.title, 0)}% to win it all`} accent />
        <StatTile label="Our pick" value={champPick?.name ?? "—"} sub={champPick ? champPick.teamName : undefined} />
      </section>

      <section>
        <SectionHeader eyebrow="The bracket" title={playoffs.champion ? `${playoffs.champion.name} wins it all` : "Bracket"} sub="Seeds are the final regular-season order (wins, then points for). Percentages are each team's chance to win that game." />
        <div className="card p-3 sm:p-5"><PlayoffBracket bracket={playoffs} /></div>
      </section>

      {pv && (
        <section className="mt-12">
          <SectionHeader eyebrow="Playoff preview" title="How we got here" />
          <div className="card p-5 sm:p-7 space-y-4 text-text-2 leading-relaxed text-[15px]">
            {pv.intro.map((para, i) => <p key={i}>{para}</p>)}
          </div>
        </section>
      )}

      <section className="mt-12">
        <SectionHeader eyebrow="The field" title="The seeds" sub="Season results left to right, with each team's playoff history." />
        <div className="grid md:grid-cols-2 gap-4">
          {playoffs.seeds.map((s) => <SeedCard key={s.ownerKey} s={s} text={pv?.seeds[s.ownerKey]} />)}
        </div>
      </section>

      {firstRound.length > 0 && (
        <section className="mt-12">
          <SectionHeader eyebrow={`Week ${weekly.regSeasonWeeks + 1}`} title={`${playoffs.rounds[0]?.name ?? "First round"} matchups`} sub="Projected scores blend each team's season average with its last four weeks." />
          <div className="grid lg:grid-cols-2 gap-4">
            {firstRound.map((m) => <MatchupCard key={`${m.a}|${m.b}`} m={m} text={pv?.matchups[`${m.a}|${m.b}`]} />)}
          </div>
        </section>
      )}

      <section className="mt-12 space-y-6">
        <div className="min-w-0">
          <SectionHeader eyebrow="Crystal ball" title="Predictions" sub={started ? "Odds as of the start of the playoffs." : "Each team's chance to reach each round and win the title."} />
          <div className="card p-2 sm:p-4"><PlayoffOdds bracket={preBracket} /></div>
          {started && (
            <div className="mt-6">
              <SectionHeader eyebrow="Live" title="Current odds" />
              <div className="card p-2 sm:p-4"><PlayoffOdds bracket={playoffs} /></div>
            </div>
          )}
          <p className="text-xs text-muted mt-3">{playoffs.method}</p>
        </div>
        {pv && (
          <div className="min-w-0">
            <div className="card p-5 sm:p-6 space-y-4">
              {pv.predictions.paragraphs.map((para, i) => <p key={i} className="text-sm text-text-2 leading-relaxed">{para}</p>)}
              <ul className="grid md:grid-cols-2 gap-x-6 gap-y-3 pt-4 border-t border-border">
                {pv.predictions.picks.map((pk, i) => {
                  const s = playoffs?.seeds.find((x) => x.ownerKey === pk.ownerKey);
                  return (
                    <li key={i} className="flex gap-3 items-start">
                      {s && <OwnerAvatar owner={{ key: s.ownerKey, name: s.name }} logo={s.logo} size={32} ring={pk.label === "Championship"} />}
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-widest text-muted flex items-center gap-1">{pk.label === "Championship" && <Trophy size={10} className="text-gold" />}{pk.label}</div>
                        <div className="text-sm text-text-2 leading-snug">{pk.text}</div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
