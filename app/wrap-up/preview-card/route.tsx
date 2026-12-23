import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getBracket, latestRecap, latestWrapUp, meta, ownerName, playoffRoundName, weekly } from "@/lib/data";
import type { WeekAward } from "@/lib/types";
import { isPlayoffTeam } from "@/lib/types";

// Served from a plain route (not the opengraph-image file convention) so the page can link it with
// a version stamp that changes whenever the card's content does. Link-preview clients such as
// iMessage cache by image URL, and the file convention's URL only changes when this code does.
export const dynamic = "force-static";
const size = { width: 1200, height: 630 };

const DISPLAY_FONT_URL = "https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuDyYMZg.ttf";

async function loadFont(): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(DISPLAY_FONT_URL);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** Headshots live in public/, so read them from disk at build time and inline them. */
async function headshot(src: string | null | undefined): Promise<string | null> {
  if (!src) return null;
  try {
    const buf = await readFile(path.join(process.cwd(), "public", src));
    return `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET() {
  const recap = latestRecap;
  const wrap = latestWrapUp;
  const week = recap?.week ?? weekly.latestWeek ?? 1;
  const displayFont = await loadFont();
  type Card = { label: string; color: string; name: string; meta: string; line: string; image?: string | null };
  const awardCard = (label: string, color: string, a: WeekAward | null | undefined): Card | null =>
    a ? { label, color, name: a.name, meta: `${a.position} · ${a.proTeam}`, line: `${a.points.toFixed(1)} pts · started by ${a.ownerName} (${a.teamName})`, image: a.headshot } : null;
  // A week's wrap-up can swap the card contents for a custom preview (used for league in-jokes);
  // the page itself always shows the real recap.
  const override = wrap?.preview;
  const cards: Card[] = override?.cards
    ? override.cards.map((c) => ({ ...c, color: c.color ?? "#34d399" }))
    : ([
        awardCard("Player of the week", "#34d399", recap?.awards.playerOfWeek),
        awardCard("QB of the week", "#34d399", recap?.awards.qbOfWeek),
        awardCard("Difference maker", "#4f86e8", recap?.awards.differenceMaker),
        awardCard("Dud of the week", "#ef4444", recap?.awards.dud),
      ].filter(Boolean) as Card[]);
  const shots = await Promise.all(cards.map((c) => headshot(c.image)));
  const hi = recap?.superlatives.highScore;
  const round = recap?.isPlayoffWeek ? playoffRoundName(week) : null;
  const eyebrow = override?.eyebrow ?? (round ? `Playoffs · ${round} · Week ${week}` : `Weekly Wrap Up · Week ${week} · ${weekly.year}`);
  const sub = override?.sub
    ? override.sub
    : override?.cards
      ? undefined
      : hi
      ? `High score: ${ownerName(hi.ownerKey)} with ${hi.score.toFixed(2)} · ${recap?.games.length ?? 0} games · ${recap?.superlatives.avgScore?.toFixed(1)} per team`
      : undefined;
  // Playoff weeks: swap the award cards for this week's playoff results and next week's odds.
  type Tile = { label: string; color: string; title: string; line: string };
  const bracket = round && !override?.cards ? getBracket(week) : null;
  const seedName = (k: string) => {
    const t = bracket?.seeds.find((x) => x.ownerKey === k);
    return t ? `(${t.seed}) ${t.name}` : ownerName(k);
  };
  const tiles: Tile[] = bracket
    ? [
        ...bracket.rounds.flatMap((r) => r.games).filter((g) => g.week === week && g.decided).map((g) => {
          const topWon = isPlayoffTeam(g.top) && g.top.ownerKey === g.winnerKey;
          const [w, l] = topWon ? [g.top, g.bottom] : [g.bottom, g.top];
          const sc = (t: typeof w) => (isPlayoffTeam(t) && t.score !== undefined ? t.score.toFixed(2) : "");
          return {
            label: `${round} · Final`, color: "#34d399",
            title: isPlayoffTeam(w) && isPlayoffTeam(l) ? `${seedName(w.ownerKey)} def. ${seedName(l.ownerKey)}` : "",
            line: `${sc(w)} – ${sc(l)}`,
          };
        }),
        ...bracket.matchups.filter((m) => m.week === week + 1 && !m.decided).map((m) => {
          const fav = m.aWinProb >= 50;
          return {
            label: `${playoffRoundName(week + 1) ?? "Next round"} · Week ${week + 1}`, color: "#4f86e8",
            title: `${seedName(m.a)} vs ${seedName(m.b)}`,
            line: `${ownerName(fav ? m.a : m.b)} ${Math.round(fav ? m.aWinProb : 100 - m.aWinProb)}% to advance · proj. ${m.aProjected.toFixed(1)}–${m.bProjected.toFixed(1)}`,
          };
        }),
      ].slice(0, 4)
    : [];
  const headline = override?.headline ?? wrap?.headline ?? `Week ${week} is in the books.`;
  const fontSize = headline.length > 90 ? 38 : headline.length > 70 ? 44 : 50;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "44px 64px 40px",
          background: "linear-gradient(180deg, #050608 0%, #101a2e 55%, #2b3038 100%)",
          color: "#f1f5f9",
          fontFamily: displayFont ? "Display" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 22, letterSpacing: 6, color: "#34d399", textTransform: "uppercase" }}>
            <div style={{ width: 54, height: 32, borderRadius: 27, background: "#162238", border: "2px solid #34d399", transform: "rotate(-30deg)" }} />
            {eyebrow}
          </div>
          <div style={{ fontSize: 22, color: "#7f8a99", fontFamily: "Helvetica, Arial, sans-serif", whiteSpace: "nowrap", flexShrink: 0, marginLeft: 24 }}>{meta.leagueName}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize, fontWeight: 800, lineHeight: 1.12, letterSpacing: -1.5, color: "#f1f5f9" }}>{headline}</div>
          {sub && <div style={{ fontSize: 26, color: "#b8c2cf", marginTop: 16, fontFamily: "Helvetica, Arial, sans-serif" }}>{sub}</div>}
        </div>
        {tiles.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            {tiles.map((t, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", width: 529, padding: "12px 18px", borderRadius: 18, background: "rgba(16,26,46,0.85)", border: `2px solid ${t.color}55`, fontFamily: "Helvetica, Arial, sans-serif" }}>
                <div style={{ fontSize: 13, letterSpacing: 2, color: t.color, textTransform: "uppercase" }}>{t.label}</div>
                <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontFamily: displayFont ? "Display" : "sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.title}</div>
                <div style={{ fontSize: 17, color: "#b8c2cf", marginTop: 2 }}>{t.line}</div>
              </div>
            ))}
          </div>
        ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
          {cards.map((x, i) =>
            x ? (
              <div key={x.label} style={{ display: "flex", alignItems: "center", gap: 16, width: 529, padding: "10px 16px", borderRadius: 18, background: "rgba(16,26,46,0.85)", border: `2px solid ${x.color}55` }}>
                <div style={{ width: 72, height: 72, borderRadius: 14, overflow: "hidden", background: "#162238", border: `2px solid ${x.color}`, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                  {shots[i] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={shots[i]!} alt="" width={72} height={72} style={{ width: 72, height: 72, objectFit: "cover", objectPosition: "top" }} />
                  ) : (
                    <div style={{ fontSize: 26, color: "#b8c2cf", marginBottom: 18 }}>{x.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2)}</div>
                  )}
                </div>
                <div style={{ display: "flex", flexDirection: "column", fontFamily: "Helvetica, Arial, sans-serif", flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, letterSpacing: 2, color: x.color, textTransform: "uppercase" }}>{x.label}</div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 2 }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: "#f1f5f9", fontFamily: displayFont ? "Display" : "sans-serif" }}>{x.name}</div>
                    <div style={{ fontSize: 16, color: "#7f8a99" }}>{x.meta}</div>
                  </div>
                  <div style={{ fontSize: 17, color: "#b8c2cf", marginTop: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {x.line}
                  </div>
                </div>
              </div>
            ) : null,
          )}
        </div>
        )}
      </div>
    ),
    { ...size, fonts: displayFont ? [{ name: "Display", data: displayFont, weight: 800, style: "normal" }] : [] },
  );
}
