import wrappedJson from "@/data/wrapped.json";
import notesJson from "@/data/wrapped-notes.json";

export interface WrappedGame {
  week: number;
  score: number;
  oppKey: string;
  oppName: string;
  oppScore: number;
  won: boolean;
  margin: number;
  type: string;
  regular: boolean;
  consolation: boolean;
  matchupId: string;
  leagueRank: number;
  leagueSize: number;
}

export interface WrappedPlayer {
  playerId: number;
  name: string;
  position: string;
  proTeam: string;
  starts: number;
  points: number;
  avg: number;
  best: { points: number; week: number } | null;
  injuredWeeks: number;
  rosterWeeks: number;
  firstStart?: number;
  headshot?: string | null;
}

export interface WrappedPick {
  round: number;
  overall: number;
  playerId: number;
  name: string;
  position: string;
  proTeam: string;
  seasonPoints: number;
  value: number;
  headshot?: string | null;
}

export interface WrappedOwner {
  ownerKey: string;
  name: string;
  teamName: string;
  logo: string | null;
  wins: number;
  losses: number;
  seed: number;
  teams: number;
  pointsFor: number;
  pointsAgainst: number;
  pfRank: number;
  paRank: number;
  totalPoints: number;
  gamesPlayed: number;
  ppg: number;
  games: WrappedGame[];
  results: string;
  high: WrappedGame;
  low: WrappedGame;
  weeklyFirsts: number;
  weeklyLasts: number;
  topHalfWeeks: number;
  streaks: { longestWin: number; longestLoss: number; openedWith: { won: boolean; length: number } | null };
  luck: { allPlayWins: number; allPlayLosses: number; allPlayWinPct: number; expectedWins: number; winsVsExpected: number; luckyRank: number; unluckyRank: number };
  closeLosses: WrappedGame[];
  closeWins: WrappedGame[];
  signatureWin: (WrappedGame & { oppSeed: number; oppSeasonLow: boolean; oppPpg: number }) | null;
  worstLoss: WrappedGame | null;
  biggestWin: WrappedGame | null;
  nemesis: { ownerKey: string; name: string; wins: number; losses: number; pointsFor: number; pointsAgainst: number } | null;
  topPlayers: WrappedPlayer[];
  mvp: WrappedPlayer | null;
  rosterCount: number;
  rosterCountRank: number;
  starterCount: number;
  quarterbacks: { list: WrappedPlayer[]; rank: number };
  kickers: number;
  defenses: number;
  injuries: { rosterWeeks: number; players: number; worst: WrappedPlayer[]; rank: number; leagueAvg: number };
  bench: { leftOnBench: number; efficiency: number; worstWeek: { week: number; left: number; wouldHaveWon: boolean; star: { name: string; points: number } | null } | null; costWins: number; wastedRank: number };
  draft: { picks: WrappedPick[]; steal: WrappedPick | null; bust: WrappedPick | null };
  pickups: { count: number; best: WrappedPlayer | null };
  career: { seasons: number; titles: number[]; rankAmongOwnSeasons: number | null; worstEver: boolean; bestEver: boolean; lastYear: { wins: number; losses: number; champion: boolean } | null };
  persona: { name: string; why: string; runnerUp: string };
}

export interface Wrapped {
  year: number;
  throughWeek: number;
  regSeasonWeeks: number;
  published: string[];
  owners: Record<string, WrappedOwner>;
}

/** Hand-written flavor for one owner's story: a line under a slide, keyed by slide id. */
export type WrappedNotes = Partial<Record<string, string>>;

export const wrapped = wrappedJson as unknown as Wrapped;
const notes = notesJson as unknown as Record<string, Record<string, WrappedNotes>>;

export function getWrapped(ownerKey: string): { data: WrappedOwner; notes: WrappedNotes } | null {
  if (!wrapped.published.includes(ownerKey)) return null;
  const data = wrapped.owners[ownerKey];
  return data ? { data, notes: notes[String(wrapped.year)]?.[ownerKey] ?? {} } : null;
}
