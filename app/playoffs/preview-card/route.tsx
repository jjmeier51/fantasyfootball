import { ImageResponse } from "next/og";
import { getBracket, meta, playoffPreview, playoffs, weekly } from "@/lib/data";

// Link-preview card for /playoffs. Served from a plain route so the page can link it with a
// content version stamp (link-preview clients cache by image URL).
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

export async function GET() {
  const displayFont = await loadFont();
  const display = displayFont ? "Display" : "sans-serif";
  const body = "Helvetica, Arial, sans-serif";
  const b = playoffs;
  const pre = getBracket(weekly.regSeasonWeeks) ?? b;
  const headline = playoffPreview?.headline ?? `${weekly.year} Playoffs`;
  const fontSize = headline.length > 110 ? 36 : headline.length > 80 ? 42 : 50;
  const seedName = (k: string) => {
    const s = b?.seeds.find((x) => x.ownerKey === k);
    return s ? `(${s.seed}) ${s.name}` : k;
  };
  const firstRound = (pre?.matchups ?? []).filter((m) => m.week === weekly.regSeasonWeeks + 1);
  type Tile = { label: string; color: string; title: string; line: string };
  const tiles: Tile[] = [
    ...firstRound.map((m) => ({
      label: `${m.round} · Week ${m.week}`, color: "#34d399",
      title: `${seedName(m.a)} vs ${seedName(m.b)}`,
      line: `${Math.round(m.aWinProb)}% – ${Math.round(100 - m.aWinProb)}%`,
    })),
    { label: "First-round byes", color: "#4f86e8", title: (b?.rounds[0]?.byes ?? []).map((t) => `(${t.seed}) ${t.name}`).join("  ·  ") || "None", line: "Seeds 1 and 2 rest in Week " + (weekly.regSeasonWeeks + 1) },
    { label: "Title favorite", color: "#f5c451", title: pre?.odds[0] ? `${pre.odds[0].name}, ${Math.round(pre.odds[0].title)}%` : "—", line: pre?.odds.slice(1, 3).map((o) => `${o.name} ${Math.round(o.title)}%`).join(" · ") ?? "" },
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "44px 64px 40px", background: "linear-gradient(180deg, #050608 0%, #101a2e 55%, #2b3038 100%)", color: "#f1f5f9", fontFamily: display }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 22, letterSpacing: 6, color: "#34d399", textTransform: "uppercase" }}>
            <div style={{ width: 54, height: 32, borderRadius: 27, background: "#162238", border: "2px solid #34d399", transform: "rotate(-30deg)" }} />
            {`Playoff Preview · ${weekly.year}`}
          </div>
          <div style={{ fontSize: 22, color: "#7f8a99", fontFamily: body, whiteSpace: "nowrap", flexShrink: 0, marginLeft: 24 }}>{meta.leagueName}</div>
        </div>
        <div style={{ display: "flex", fontSize, fontWeight: 800, lineHeight: 1.12, letterSpacing: -1.5 }}>{headline}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
          {tiles.map((t) => (
            <div key={t.label} style={{ display: "flex", flexDirection: "column", width: 529, padding: "12px 18px", borderRadius: 18, background: "rgba(16,26,46,0.85)", border: `2px solid ${t.color}55`, fontFamily: body }}>
              <div style={{ fontSize: 13, letterSpacing: 2, color: t.color, textTransform: "uppercase" }}>{t.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, fontFamily: display, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.title}</div>
              <div style={{ fontSize: 17, color: "#b8c2cf", marginTop: 2 }}>{t.line}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: displayFont ? [{ name: "Display", data: displayFont, weight: 800, style: "normal" }] : [] },
  );
}
