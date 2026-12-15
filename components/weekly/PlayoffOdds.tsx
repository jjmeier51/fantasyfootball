import Link from "next/link";
import clsx from "clsx";
import type { Playoffs } from "@/lib/types";
import { fmt } from "@/lib/format";
import OwnerAvatar from "@/components/OwnerAvatar";

function Bar({ pct, strong }: { pct: number; strong?: boolean }) {
  return (
    <div className="flex items-center gap-2 justify-end">
      <div className="h-1.5 w-10 lg:w-16 rounded-full bg-white/5 overflow-hidden hidden md:block">
        <div className={clsx("h-full rounded-full", strong ? "bg-gold" : "bg-cool")} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <span className={clsx("tabular w-12 text-right", strong ? "text-gold font-semibold" : "text-text-2")}>{pct >= 99.95 ? "100%" : `${fmt(pct, pct < 10 ? 1 : 0)}%`}</span>
    </div>
  );
}

/** Odds to reach each round and win it all, from the bracket simulation. */
export default function PlayoffOdds({ bracket }: { bracket: Playoffs }) {
  const showSemis = bracket.odds.some((o) => o.semis !== undefined && o.semis < 100);
  return (
    <div className="overflow-x-auto">
      <table className="data w-full">
        <thead>
          <tr>
            <th className="text-right w-10">Seed</th>
            <th>Team</th>
            <th className="text-right hidden lg:table-cell">Proj. score</th>
            {showSemis && <th className="text-right">Semis</th>}
            <th className="text-right">Final</th>
            <th className="text-right">Title</th>
          </tr>
        </thead>
        <tbody>
          {bracket.odds.map((o) => (
            <tr key={o.ownerKey}>
              <td className="text-right text-muted tabular">{o.seed}</td>
              <td>
                <Link href={`/owners/${o.ownerKey}`} className="flex items-center gap-2.5 min-w-0 group">
                  <OwnerAvatar owner={{ key: o.ownerKey, name: o.name }} logo={o.logo} size={28} />
                  <span className="min-w-0">
                    <span className="block font-medium truncate max-w-[10rem] sm:max-w-none group-hover:text-gold">{o.teamName || o.name}</span>
                    <span className="block text-[11px] text-muted truncate">{o.name}</span>
                  </span>
                </Link>
              </td>
              <td className="text-right tabular text-text-2 hidden lg:table-cell">{fmt(o.projected, 1)}</td>
              {showSemis && <td className="text-right"><Bar pct={o.semis ?? 0} /></td>}
              <td className="text-right"><Bar pct={o.final ?? 0} /></td>
              <td className="text-right"><Bar pct={o.title} strong /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
