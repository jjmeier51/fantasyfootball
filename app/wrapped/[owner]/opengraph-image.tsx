import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { meta } from "@/lib/data";
import { getWrapped, wrapped } from "@/lib/wrapped";

export const alt = "League of Gangstars Wrapped";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const DISPLAY_FONT_URL = "https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuDyYMZg.ttf";

async function loadFont(): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(DISPLAY_FONT_URL);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

async function png(src?: string | null): Promise<string | null> {
  if (!src) return null;
  try {
    const buf = await readFile(path.join(process.cwd(), "public", src));
    return `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export function generateStaticParams() {
  return wrapped.published.map((owner) => ({ owner }));
}

/** The link preview for a Wrapped story: title, team and the season's top three players. */
export default async function WrappedCard({ params }: { params: Promise<{ owner: string }> }) {
  const { owner } = await params;
  const w = getWrapped(owner);
  const font = await loadFont();
  const o = w?.data;
  const colors = ["#ff4fa3", "#c6ff3d", "#5b2cff"];
  const shots = o ? await Promise.all(o.topPlayers.slice(0, 3).map((p) => png(p.headshot))) : [];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#08080b", color: "#f6f5ef", fontFamily: font ? "Display" : "sans-serif", position: "relative" }}>
        <div style={{ position: "absolute", left: -260, top: -260, width: 760, height: 760, borderRadius: 380, background: "#5b2cff", opacity: 0.55, display: "flex" }} />
        <div style={{ position: "absolute", right: -200, bottom: -320, width: 700, height: 700, borderRadius: 350, background: "#ff4fa3", opacity: 0.35, display: "flex" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, width: 700 }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 7, textTransform: "uppercase" }}>{meta.leagueName}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 150, lineHeight: 0.9, letterSpacing: -6, color: "#c6ff3d" }}>Wrapped</div>
            <div style={{ display: "flex", alignItems: "center", marginTop: 26 }}>
              <div style={{ display: "flex", background: "#c6ff3d", color: "#08080b", fontSize: 34, padding: "6px 24px", borderRadius: 40 }}>{`${wrapped.year}`}</div>
              <div style={{ display: "flex", fontSize: 44, marginLeft: 22 }}>{o?.teamName ?? ""}</div>
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 28, opacity: 0.85 }}>{o ? `${o.name}'s ${wrapped.year} season, in stories.` : ""}</div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", position: "relative" }}>
          {shots.map((src, k) => (
            <div
              key={k}
              style={{ position: "absolute", display: "flex", overflow: "hidden", alignItems: "flex-end", justifyContent: "center", background: colors[k], borderRadius: 999,
                width: [300, 210, 190][k], height: [300, 210, 190][k], left: [70, 250, 20][k], top: [130, 60, 380][k] }}
            >
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              {src ? <img src={src} width={[412, 290, 262][k]} height={[300, 210, 190][k]} style={{ objectFit: "cover" }} /> : null}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: "Display", data: font, weight: 800, style: "normal" }] : [] },
  );
}
