import Link from "next/link";
import clsx from "clsx";
import { fmt } from "@/lib/format";
import type { PlayoffMatchup, PlayoffSeed } from "@/lib/types";
import { Pill } from "@/components/ui";
import OwnerAvatar from "@/components/OwnerAvatar";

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

/** An upcoming playoff game: projected scores, win-probability bar, head-to-head pills and analysis. */
export default function PlayoffMatchupCard({ m, seeds, text }: { m: PlayoffMatchup; seeds: PlayoffSeed[]; text?: string }) {
  const seed = (k: string) => seeds.find((s) => s.ownerKey === k);
  const a = seed(m.a), b = seed(m.b);
  if (!a || !b) return null;
  const earlier = m.h2h.thisSeason.filter((g) => g.week < m.week);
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
        {earlier.map((g) => (
          <Pill key={g.week} tone="cool">Week {g.week}: {g.winnerKey === m.a ? a.name : b.name} {fmt(Math.max(g.aScore, g.bScore))}–{fmt(Math.min(g.aScore, g.bScore))}</Pill>
        ))}
      </div>
      {text && <p className="px-4 sm:px-5 pb-5 text-sm text-text-2 leading-relaxed border-t border-border pt-4">{text}</p>}
    </article>
  );
}
