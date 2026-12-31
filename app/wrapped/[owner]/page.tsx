import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { notFound } from "next/navigation";
import { meta } from "@/lib/data";
import { getWrapped, wrapped } from "@/lib/wrapped";
import WrappedStories from "@/components/wrapped/WrappedStories";
import "../wrapped.css";

// Archivo's width axis gives the story its tall condensed numerals and wide labels.
const archivo = Archivo({ variable: "--font-wrapped", subsets: ["latin"], axes: ["wdth"] });

export const dynamicParams = false;

export function generateStaticParams() {
  return wrapped.published.map((owner) => ({ owner }));
}

export async function generateMetadata({ params }: { params: Promise<{ owner: string }> }): Promise<Metadata> {
  const { owner } = await params;
  const w = getWrapped(owner);
  if (!w) return {};
  const title = `Wrapped ${wrapped.year}: ${w.data.teamName}`;
  const description = `${w.data.name}'s ${wrapped.year} season in ${meta.leagueName}, in stories.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", siteName: meta.leagueName, url: `https://www.leagueofgangstars.com/wrapped/${owner}` },
    twitter: { card: "summary_large_image", title, description },
    alternates: { canonical: `https://www.leagueofgangstars.com/wrapped/${owner}` },
    robots: { index: false },
  };
}

export default async function WrappedPage({ params }: { params: Promise<{ owner: string }> }) {
  const { owner } = await params;
  const w = getWrapped(owner);
  if (!w) notFound();
  return (
    <WrappedStories
      owner={w.data}
      notes={w.notes}
      year={wrapped.year}
      leagueName={meta.leagueName}
      closeHref={`/owners/${owner}`}
      fontClass={archivo.variable}
    />
  );
}
