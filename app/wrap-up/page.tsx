import type { Metadata } from "next";
import { latestRecap, latestWrapUp, playoffRoundName, previewCardVersion, weekly } from "@/lib/data";
import { PageHero } from "@/components/ui";
import WrapUpView from "@/components/weekly/WrapUpView";

const round = latestRecap?.isPlayoffWeek ? playoffRoundName(latestRecap.week) : null;
const title = latestWrapUp?.championship ? "Championship Preview" : latestRecap ? (round ? `${round} Wrap Up` : `Week ${latestRecap.week} Wrap Up`) : "Weekly Wrap Up";
const description = latestWrapUp?.headline ?? "The week that was, around the NFL and inside the league.";
const card = `https://www.leagueofgangstars.com/wrap-up/preview-card?v=${previewCardVersion()}`;
const cardImage = { url: card, width: 1200, height: 630, type: "image/png", alt: "Weekly Wrap Up" };

export const metadata: Metadata = {
  title: "Weekly Wrap Up",
  description,
  alternates: { canonical: "https://www.leagueofgangstars.com/wrap-up" },
  openGraph: { title: `${title} · ${weekly.year}`, description, url: "https://www.leagueofgangstars.com/wrap-up", type: "article", images: [cardImage] },
  twitter: { card: "summary_large_image", title: `${title} · ${weekly.year}`, description, images: [card] },
};

export default function WrapUpPage() {
  if (!latestRecap) {
    return <PageHero eyebrow={`${weekly.year} season`} title="Weekly Wrap Up" sub="No completed weeks yet. Check back after Week 1 wraps." />;
  }
  return <WrapUpView recap={latestRecap} wrap={latestWrapUp} />;
}
