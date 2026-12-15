import Link from "next/link";
import clsx from "clsx";
import { Trophy } from "lucide-react";
import type { BracketGame, PlayoffMatchup, PlayoffPlaceholder, PlayoffTeam, Playoffs } from "@/lib/types";
import { isPlayoffTeam } from "@/lib/types";
import { fmt } from "@/lib/format";
import OwnerAvatar from "@/components/OwnerAvatar";

function TeamRow({ t, game, prob }: { t: PlayoffTeam | PlayoffPlaceholder; game?: BracketGame; prob?: number }) {
  if (!isPlayoffTeam(t)) {
    return <div className="flex items-center gap-2 px-3 py-2 text-xs italic text-muted min-h-[44px]">{t.placeholder}</div>;
  }
  const won = !!game?.decided && game.winnerKey === t.ownerKey;
  const lost = !!game?.decided && game.winnerKey !== t.ownerKey;
  return (
    <Link href={`/owners/${t.ownerKey}`} className={clsx("flex items-center gap-2 px-3 py-2 min-h-[44px] group", won && "bg-gold/10", lost && "opacity-55")}>
      <span className="text-[10px] text-muted w-4 tabular shrink-0">{t.seed ?? ""}</span>
      <OwnerAvatar owner={{ key: t.ownerKey, name: t.name }} logo={t.logo} size={24} />
      <span className="min-w-0 flex-1">
        <span className={clsx("block text-sm truncate group-hover:text-gold", won && "font-semibold")}>{t.name}</span>
        <span className="block text-[10px] text-muted truncate">{t.teamName}</span>
      </span>
      {game?.decided && t.score !== undefined ? (
        <span className={clsx("tabular text-sm", won ? "text-gold font-semibold" : "text-text-2")}>{fmt(t.score)}</span>
      ) : prob !== undefined ? (
        <span className="tabular text-[11px] text-text-2">{Math.round(prob)}%</span>
      ) : null}
    </Link>
  );
}

function probFor(matchups: PlayoffMatchup[], g: BracketGame, side: "top" | "bottom"): number | undefined {
  const a = g.top, b = g.bottom;
  if (!isPlayoffTeam(a) || !isPlayoffTeam(b) || g.decided) return undefined;
  const m = matchups.find((x) => (x.a === a.ownerKey && x.b === b.ownerKey) || (x.a === b.ownerKey && x.b === a.ownerKey));
  if (!m) return undefined;
  const aProb = m.a === a.ownerKey ? m.aWinProb : 100 - m.aWinProb;
  return side === "top" ? aProb : 100 - aProb;
}

/** Bracket columns, one per round; byes sit at the top of the first round. */
export default function PlayoffBracket({ bracket, currentWeek }: { bracket: Playoffs; currentWeek?: number }) {
  const last = bracket.rounds.length - 1;
  return (
    <div className="overflow-x-auto scrollbar-thin -mx-1 px-1 pb-2">
      <div className="flex gap-5 min-w-max items-stretch">
        {bracket.rounds.map((rd) => (
          <div key={rd.week} className="flex flex-col w-64">
            <div className={clsx("text-[10px] uppercase tracking-widest text-center mb-3", rd.week === currentWeek ? "text-gold" : "text-muted")}>
              {rd.name} · Week {rd.week}
            </div>
            <div className="flex flex-col justify-around gap-4 flex-1">
              {rd.byes.map((t) => (
                <div key={t.ownerKey} className="card overflow-hidden">
                  <TeamRow t={t} />
                  <div className="px-3 py-1.5 text-[10px] uppercase tracking-widest text-muted border-t border-border">First-round bye</div>
                </div>
              ))}
              {rd.games.map((g, i) => (
                <div key={i} className={clsx("card overflow-hidden divide-y divide-border", rd.index === last && "border-gold/50 shadow-[0_0_30px_-10px_rgba(52,211,153,0.5)]")}>
                  {rd.index === last && (
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-widest text-gold flex items-center gap-1.5"><Trophy size={11} /> Championship</div>
                  )}
                  <TeamRow t={g.top} game={g} prob={probFor(bracket.matchups, g, "top")} />
                  <TeamRow t={g.bottom} game={g} prob={probFor(bracket.matchups, g, "bottom")} />
                </div>
              ))}
              {rd.index === last && bracket.thirdPlace && (
                <div className="card overflow-hidden divide-y divide-border opacity-90">
                  <div className="px-3 py-1.5 text-[10px] uppercase tracking-widest text-muted">Third place</div>
                  {bracket.thirdPlace.teams.length === 2 ? (
                    bracket.thirdPlace.teams.map((t) => <TeamRow key={t.ownerKey} t={t} />)
                  ) : (
                    <div className="px-3 py-2 text-xs italic text-muted">Semifinal losers</div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {bracket.champion && (
          <div className="flex flex-col w-56 justify-center">
            <div className="text-[10px] uppercase tracking-widest text-center mb-3 text-gold">Champion</div>
            <div className="card p-4 flex flex-col items-center gap-2 text-center border-gold/60 shadow-[0_0_40px_-10px_rgba(52,211,153,0.6)]">
              <Trophy className="text-gold" size={28} />
              <OwnerAvatar owner={{ key: bracket.champion.ownerKey, name: bracket.champion.name }} logo={bracket.champion.logo} size={48} ring />
              <div className="font-display text-xl gold-text">{bracket.champion.name}</div>
              <div className="text-xs text-muted">{bracket.champion.teamName}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
