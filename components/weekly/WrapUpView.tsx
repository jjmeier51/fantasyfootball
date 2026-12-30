import Link from "next/link";
import { ArrowRight, ExternalLink, Sparkles } from "lucide-react";
import type { FunFactSpot, WeekRecap, WrapUp } from "@/lib/types";
import { fmt, ordinal } from "@/lib/format";
import { getBracket, getPrediction, ownerName, playoffRoundName, recapWeeks, weekly } from "@/lib/data";
import { PageHero, SectionHeader, StatTile } from "@/components/ui";
import GameBox from "./GameBox";
import AwardCard from "./AwardCard";
import StandingsTable from "./StandingsTable";
import PredictorTable from "./PredictorTable";
import WeekPicker from "./WeekPicker";
import PlayoffBracket from "./PlayoffBracket";
import PlayoffOdds from "./PlayoffOdds";
import PlayoffMatchupCard from "./PlayoffMatchupCard";
import ChampionshipPreview from "./ChampionshipPreview";

function FunFacts({ wrap, at, className = "mt-6" }: { wrap?: WrapUp; at: FunFactSpot; className?: string }) {
  const facts = wrap?.funFacts?.filter((f) => f.at === at) ?? [];
  if (!facts.length) return null;
  return (
    <div className={`grid gap-4 ${facts.length > 1 ? "md:grid-cols-2" : ""} ${className}`}>
      {facts.map((f) => (
        <aside key={f.title} className="card p-4 sm:p-5 border-gold/30 bg-gold/[0.04]">
          <div className="eyebrow mb-1.5 flex items-center gap-1.5"><Sparkles size={12} /> Fun fact</div>
          <div className="font-display text-lg leading-snug">{f.title}</div>
          <p className="mt-1.5 text-sm text-text-2 leading-relaxed">{f.text}</p>
        </aside>
      ))}
    </div>
  );
}

export default function WrapUpView({ recap, wrap }: { recap: WeekRecap; wrap?: WrapUp }) {
  const sup = recap.superlatives;
  const prediction = getPrediction(recap.week);
  const gameById = new Map(recap.games.map((g) => [g.matchupId, g]));
  const blow = sup.blowout ? gameById.get(sup.blowout.matchupId) : undefined;
  const close = sup.closest ? gameById.get(sup.closest.matchupId) : undefined;
  const loser = (g: typeof blow) => (g ? (g.winnerKey === g.home.ownerKey ? g.away : g.home) : undefined);
  // Playoff mode: weeks after the regular season get the bracket, playoff/consolation split and
  // championship odds in place of standings and the playoff predictor.
  const isPO = !!recap.isPlayoffWeek;
  const bracket = getBracket(recap.week);
  const roundName = isPO ? playoffRoundName(recap.week) : null;
  const finalRegWeek = recap.week === weekly.regSeasonWeeks && !!bracket;
  const playoffGames = isPO ? recap.games.filter((g) => !g.isConsolation) : recap.games;
  const consolationGames = isPO ? recap.games.filter((g) => g.isConsolation) : [];
  // Next round's games, with win probabilities, once both teams are known.
  const nextUp = isPO && bracket ? bracket.matchups.filter((m) => m.week === recap.week + 1 && !m.decided) : [];
  const nextRound = nextUp.length ? playoffRoundName(recap.week + 1) : null;
  // Semifinal week with a written championship preview: the preview leads the page.
  const finalGame = wrap?.championship && nextUp.length === 1 ? nextUp[0] : null;
  return (
    <div>
      <PageHero
        eyebrow={isPO ? `${weekly.year} Playoffs · ${roundName ?? "Playoffs"} · Week ${recap.week}${wrap?.published ? ` · ${wrap.published}` : ""}` : `${weekly.year} season · Week ${recap.week}${wrap?.published ? ` · ${wrap.published}` : ""}`}
        title={wrap?.headline ?? (isPO ? `${roundName ?? "Playoff"} Wrap Up` : `Week ${recap.week} Wrap Up`)}
        sub={wrap?.dek}
      >
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <WeekPicker weeks={recapWeeks} current={recap.week} base="/wrap-up" />
          {isPO || finalRegWeek ? (
            <Link href="/playoffs" className="inline-flex items-center gap-1.5 text-sm text-gold hover:underline">Playoff bracket &amp; odds <ArrowRight size={14} /></Link>
          ) : (
            <Link href="/standings" className="inline-flex items-center gap-1.5 text-sm text-gold hover:underline">Standings &amp; Playoff Predictor <ArrowRight size={14} /></Link>
          )}
        </div>
      </PageHero>

      {finalRegWeek && (
        <Link href="/playoffs" className="card card-hover p-4 sm:p-5 mb-6 flex flex-wrap items-center justify-between gap-3 border-gold/40">
          <div>
            <div className="eyebrow mb-1">The playoffs are set</div>
            <div className="font-display text-xl">Read the {weekly.year} Playoff Preview: bracket, seeds, matchups and predictions</div>
          </div>
          <ArrowRight className="text-gold" />
        </Link>
      )}

      {finalGame && bracket && wrap && <ChampionshipPreview wrap={wrap} bracket={bracket} final={finalGame} />}

      {finalGame && <SectionHeader eyebrow="Quick wrap up" title={`Week ${recap.week}: how we got here`} />}

      {wrap && (
        <section className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
          <div className="card p-5 sm:p-7">
            <div className="eyebrow mb-2">Around the NFL</div>
            <h2 className="font-display text-2xl sm:text-3xl leading-tight">What happened this week, for fantasy purposes</h2>
            <div className="mt-4 space-y-4 text-text-2 leading-relaxed text-[15px]">
              {wrap.nfl.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className="mt-5 text-[11px] text-muted flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Sources:</span>
              {wrap.nfl.sources.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-gold">{s.name} <ExternalLink size={10} /></a>
              ))}
            </div>
          </div>
          <div className="card p-5 sm:p-6">
            <div className="eyebrow mb-3">Quick hits</div>
            <ul className="space-y-3">
              {wrap.nfl.bullets.map((b) => (
                <li key={b.label} className="text-sm leading-relaxed">
                  <span className="font-semibold text-text">{b.label}. </span>
                  <span className="text-text-2">{b.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <FunFacts wrap={wrap} at="top" />

      <section className="mt-10">
        <SectionHeader eyebrow="League of Gangstars" title={`Week ${recap.week} in the league`} sub={`${recap.games.length} games · ${fmt(sup.totalPoints, 1)} total points · ${fmt(sup.avgScore, 1)} per team`} />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatTile label="High score" value={fmt(sup.highScore?.score)} sub={sup.highScore ? ownerName(sup.highScore.ownerKey) : undefined} accent href={sup.highScore ? `/owners/${sup.highScore.ownerKey}` : undefined} />
          <StatTile label="Low score" value={<span className="text-bad">{fmt(sup.lowScore?.score)}</span>} sub={sup.lowScore ? ownerName(sup.lowScore.ownerKey) : undefined} />
          <StatTile label="Biggest blowout" value={`+${fmt(sup.blowout?.margin, 1)}`} sub={blow ? `${ownerName(blow.winnerKey)} over ${loser(blow)?.name}` : undefined} />
          <StatTile label="Closest game" value={fmt(sup.closest?.margin, 1)} sub={close ? `${ownerName(close.winnerKey)} over ${loser(close)?.name}` : undefined} />
        </div>
        <div className="space-y-4">
          {playoffGames.map((g, i) => <GameBox key={g.matchupId} game={g} index={i} blurb={wrap?.games[g.matchupId]} />)}
        </div>
        <FunFacts wrap={wrap} at="games" />
        {consolationGames.length > 0 && (
          <div className="mt-8">
            <SectionHeader eyebrow="For pride" title="Consolation bracket" sub="Teams that missed the playoffs, playing out the string." />
            <div className="space-y-4">
              {consolationGames.map((g, i) => <GameBox key={g.matchupId} game={g} index={i + 1} blurb={wrap?.games[g.matchupId]} />)}
            </div>
            <FunFacts wrap={wrap} at="consolation" />
          </div>
        )}
      </section>

      {isPO && bracket && (
        <section className="mt-10">
          <SectionHeader eyebrow="The road to the title" title="Playoff bracket" sub={`Where things stand after Week ${recap.week}.`} action={<Link href="/playoffs" className="text-sm text-gold hover:underline">Playoff page →</Link>} />
          <div className="card p-3 sm:p-5"><PlayoffBracket bracket={bracket} currentWeek={recap.week} /></div>
          <FunFacts wrap={wrap} at="bracket" />
        </section>
      )}

      {bracket && nextUp.length > 0 && !finalGame && (
        <section className="mt-10">
          <SectionHeader eyebrow={`Up next · Week ${recap.week + 1}`} title={`${nextRound ?? "Next round"} preview`} sub="Projected scores blend each team's season average with its last four weeks. Percentages are each team's chance to win the game." />
          <div className="grid lg:grid-cols-2 gap-4">
            {nextUp.map((m) => <PlayoffMatchupCard key={`${m.a}|${m.b}`} m={m} seeds={bracket.seeds} text={wrap?.nextUp?.[`${m.a}|${m.b}`]} />)}
          </div>
          <FunFacts wrap={wrap} at="nextUp" />
        </section>
      )}

      <section className="mt-10">
        <SectionHeader eyebrow="Hardware" title="Awards of the week" sub="Player of the week is the top non-QB starter. Dud is the starter who fell furthest below projection. Difference maker is the biggest over-projection on a winning team." />
        <div className="grid md:grid-cols-2 gap-4">
          <AwardCard label="Player of the week" award={recap.awards.playerOfWeek} blurb={wrap?.awards.playerOfWeek} />
          <AwardCard label="QB of the week" award={recap.awards.qbOfWeek} blurb={wrap?.awards.qbOfWeek} />
          <AwardCard label="Dud of the week" award={recap.awards.dud} blurb={wrap?.awards.dud} tone="bad" />
          <AwardCard label="Difference maker" award={recap.awards.differenceMaker} blurb={wrap?.awards.differenceMaker} tone="cool" />
        </div>
        <FunFacts wrap={wrap} at="awards" />
      </section>

      {isPO && bracket ? (
        <section className="mt-10 space-y-10">
          <div className="min-w-0">
            <SectionHeader eyebrow="Crystal ball" title={bracket.champion ? "Final odds" : "Championship odds"} sub={bracket.champion ? `${bracket.champion.name} won the title.` : "Each remaining team's chance to reach the final and win it, from 20,000 simulated brackets."} />
            <div className="card p-2 sm:p-4"><PlayoffOdds bracket={bracket} /></div>
          </div>
          <div className="min-w-0">
            <SectionHeader eyebrow="Regular season" title="Final standings" action={<Link href="/standings" className="text-sm text-gold hover:underline">Full standings →</Link>} />
            <div className="card p-2 sm:p-4"><StandingsTable rows={recap.standings} playoffTeams={weekly.playoffTeamCount} compact /></div>
          </div>
        </section>
      ) : (
      <section className="mt-10 grid lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <SectionHeader eyebrow={`Through week ${recap.week}`} title="Standings" sub="Ties broken by points for." action={<Link href="/standings" className="text-sm text-gold hover:underline">Full standings →</Link>} />
          <div className="card p-2 sm:p-4"><StandingsTable rows={recap.standings} playoffTeams={weekly.playoffTeamCount} compact /></div>
        </div>
        {prediction && (
          <div className="min-w-0">
            <SectionHeader eyebrow="Crystal ball" title="Playoff Predictor" sub={`Projected final regular-season order after week ${recap.week}. ${prediction.rows.filter((r) => r.movement).length ? "Arrows show movement since last week." : ""}`} action={<Link href="/standings#predictor" className="text-sm text-gold hover:underline">Details →</Link>} />
            <div className="card p-2 sm:p-4"><PredictorTable prediction={prediction} /></div>
          </div>
        )}
      </section>
      )}
      {!isPO && prediction && (
        <p className="text-xs text-muted mt-4">
          {prediction.rows[0] ? `${prediction.rows[0].name} projects to finish ${ordinal(1)} with about ${fmt(prediction.rows[0].projectedWins, 1)} wins. ` : ""}{wrap?.predictorNote}
        </p>
      )}
    </div>
  );
}
