// Types mirroring the JSON produced by sync/normalize.py and sync/build_stats.py.

export interface RosterPlayer {
  playerId: number | null;
  name: string;
  position: string;
  proTeam: string;
  slot?: string;
  points?: number | null;
  seasonPoints?: number | null;
}

export interface TeamSeason {
  teamId: number;
  ownerKey: string;
  coOwnerKeys: string[];
  name: string;
  abbrev: string;
  logo: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  seed: number;
  finalRank: number;
  roster: RosterPlayer[];
  fromOverride?: boolean;
}

export interface MatchupSide {
  teamId: number;
  ownerKey: string;
  score: number;
}

export interface Matchup {
  id: string;
  week: number;
  isPlayoff: boolean;
  type: string;
  home: MatchupSide;
  away: MatchupSide;
  winnerKey: string | null;
  decided: boolean;
  fromOverride?: boolean;
  multiWeek?: boolean;
}

export interface DraftPick {
  round: number;
  pick: number;
  overall: number;
  teamId: number | null;
  ownerKey: string | null;
  playerId: number | null;
  playerName: string;
  position: string;
  proTeam: string;
  seasonPoints?: number | null;
  keeper: boolean;
  bid: number | null;
}

export interface BoxEntry {
  teamId: number;
  ownerKey: string | null;
  players: RosterPlayer[];
}

export interface Honors {
  champion: string | null;
  runnerUp: string | null;
  third: string | null;
  lastPlace: string | null;
  regSeasonChamp: string | null;
  topScorer: string | null;
}

export type CoverageState = "full" | "partial" | "missing" | "n/a";

export interface Coverage {
  fields: Record<string, CoverageState>;
  tier: "full" | "partial" | "missing";
  screenshotsNeeded: string[];
  source: string;
}

export interface Season {
  year: number;
  name: string;
  teamCount: number;
  regSeasonWeeks: number;
  playoffTeamCount: number;
  isComplete: boolean;
  completedWeeks: number[];
  currentWeek: number | null;
  source: string;
  teams: TeamSeason[];
  matchups: Matchup[];
  draft: DraftPick[];
  boxscores: Record<string, BoxEntry[]>;
  honors: Honors;
  championRoster: RosterPlayer[] | null;
  championRosterSource: "title-week" | "final-roster" | "override" | null;
  warnings: string[];
  hasOverride?: boolean;
  honorsNote?: string | null;
  coverage: Coverage;
}

export interface League {
  leagueName: string;
  seasons: Season[];
}

export interface Owner {
  key: string;
  name: string;
  color: string | null;
  swids: string[];
  active: boolean;
  seasons: number[];
  firstSeason: number | null;
  lastSeason: number | null;
  teamNames: Record<string, { name: string; abbrev: string; teamId: number }>;
  logos: Record<string, string>;
  currentLogo: string | null;
  titles: number[];
}

export interface GameRef {
  value: number;
  year: number;
  week: number;
  oppKey: string;
  matchupId: string;
  won: boolean | null;
  oppScore: number;
}

export interface Streak {
  length: number;
  start: { year: number; week: number };
  end: { year: number; week: number };
}

export interface Finish {
  year: number;
  rank: number | null;
  seed: number | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  teamName: string;
  logo: string | null;
  madePlayoffs: boolean;
  isComplete: boolean;
  expectedWins: number | null;
  pfZ: number | null;
  champion: boolean;
}

export interface Career {
  ownerKey: string;
  name: string;
  seasons: number;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  gamesPlayed: number;
  titles: number[];
  runnerUps: number[];
  thirds: number[];
  lastPlaces: number[];
  regSeasonTitles: number[];
  topScorerSeasons: number[];
  playoffApps: number[];
  playoffWins: number;
  playoffLosses: number;
  finalsApps: number[];
  finishes: Finish[];
  bestFinish: number | null;
  worstFinish: number | null;
  avgFinish: number | null;
  allPlayWins: number;
  allPlayLosses: number;
  expectedWins: number;
  luck: number;
  weeksTop: number;
  weeksBottom: number;
  highWeek: GameRef | null;
  lowWeek: GameRef | null;
  biggestWin: GameRef | null;
  worstLoss: GameRef | null;
  longestWinStreak: Streak | null;
  longestLossStreak: Streak | null;
  currentStreak: { type: string; length: number } | null;
  pfZAvg: number;
  coverageSeasons: number[];
  winPct: number;
  ppg: number;
  papg: number;
  playoffRecord: string;
}

export interface RecordEntry {
  ownerKey: string;
  value: number;
  year?: number;
  week?: number;
  oppKey?: string;
  matchupId?: string;
  teamName?: string;
  logo?: string | null;
  score?: number;
  oppScore?: number;
  isPlayoff?: boolean;
  won?: boolean | null;
  record?: string;
  pointsFor?: number;
  finalRank?: number | null;
  champion?: boolean;
  seasons?: number;
  endYear?: number;
  endWeek?: number;
  wins?: number;
  losses?: number;
  expectedWins?: number;
  luck?: number;
  allPlay?: string;
  player?: string;
  position?: string;
  proTeam?: string;
  headshot?: string | null;
  weeks?: number | null;
  totalWeeks?: number | null;
  source?: string;
  qbRank?: number | null;
}

export interface RecordDef {
  id: string;
  category: "singleGame" | "season" | "career" | "playoffs" | "streaks" | "oddities" | "waiver";
  title: string;
  unit: string;
  better: "high" | "low";
  description: string;
  entries: RecordEntry[];
  keepOrder?: boolean;
}

export interface H2HCell {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  playoffWins: number;
  playoffLosses: number;
  games: number;
  streak: { type: string; length: number } | null;
  lastYear: number | null;
  biggestWin: { margin: number; year: number; week: number; matchupId: string } | null;
  closest: { margin: number; year: number; week: number; matchupId: string } | null;
  avgMargin: number;
}

export interface H2HGame {
  matchupId: string;
  year: number;
  week: number;
  type: string;
  isPlayoff: boolean;
  scores: Record<string, number>;
  winnerKey: string | null;
}

export interface TeamSeasonRank {
  ownerKey: string;
  year: number;
  teamName: string;
  logo: string | null;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  pointsFor: number;
  pfZ: number;
  finalRank: number | null;
  result: "champion" | "runnerUp" | "third" | "playoffs" | "missed";
  score: number;
  components: { winPct: number; scoring: number; playoffs: number };
  rank: number;
}

export interface GoatRow {
  ownerKey: string;
  score: number;
  components: Record<string, number>;
  seasons: number;
  rank: number;
  adjusted?: boolean;
}

export interface LuckRow {
  ownerKey: string;
  year: number;
  teamName: string;
  logo: string | null;
  wins: number;
  losses: number;
  expectedWins: number;
  luck: number;
  allPlay: string;
  isComplete: boolean;
  finalRank: number | null;
}

export interface DraftProfile {
  drafts: number;
  picks: number;
  facts: string[];
  firstKRound: number | null;
  firstToK: number;
  firstDSTRound: number | null;
  firstToDST: number;
  firstQBRound: number | null;
  firstToQB: number;
  firstTERound: number | null;
  firstToTE: number;
  favoriteTeam?: { team: string; name: string; picks: number; pct: number; leaguePct: number; streak: number };
  mostDraftedPlayer?: { name: string; times: number };
  earlyRoundMix?: Record<string, number>;
}

export interface DraftValueRow {
  ownerKey: string;
  year: number;
  player: string;
  position: string;
  proTeam: string;
  round: number;
  overall: number;
  seasonPoints: number;
  finishRank: number;
  posFinishRank?: number;
  posDraftRank?: number;
  value: number;
  rank?: number;
}

export interface FunFact {
  id: string;
  category: string;
  text: string;
  tone?: "positive" | "negative" | "neutral";
  ownerKey?: string;
  year?: number;
  href?: string;
}

export interface TrophySide {
  ownerKey: string;
  name: string;
  teamName: string;
  logo: string | null;
  record: string;
  pointsFor: number | null;
  seed: number | null;
}

export interface Trophy {
  year: number;
  isComplete: boolean;
  champion: TrophySide | null;
  runnerUp: TrophySide | null;
  third: TrophySide | null;
  lastPlace: TrophySide | null;
  regSeasonChamp: TrophySide | null;
  topScorer: TrophySide | null;
  titleGame: { matchupId: string; week: number; winnerScore: number; loserScore: number } | null;
  playoffRun: { week: number; oppKey: string; oppName: string; score: number; oppScore: number; matchupId: string; won?: boolean | null }[];
  roster: RosterPlayer[] | null;
  rosterSource: "title-week" | "final-roster" | "override" | null;
  coverageTier: string;
  teamCount: number;
  note?: string | null;
}

export interface BestTeamRoster {
  playerId: number | null;
  name: string;
  position: string;
  proTeam: string;
  seasonPoints: number | null;
  starter: boolean | null;
}

export interface BestTeam {
  year: number;
  teamName: string;
  logo: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  seed: number | null;
  finalRank: number | null;
  rank: number;
  result: TeamSeasonRank["result"];
  score: number;
  roster: BestTeamRoster[];
}

export interface Mvp {
  playerId: number | null;
  name: string;
  position: string;
  proTeam: string;
  year: number;
  teamName: string;
  points: number;
  seasonPoints: number | null;
  weeks: number | null;
  totalWeeks: number | null;
  source: "rostered-weeks" | "season-total";
  espnUrl: string | null;
  headshot: string | null;
  ownerKey?: string;
  pickup?: boolean;
}

export interface TradePlayer {
  playerId: number | null;
  name: string;
  position: string;
  proTeam: string;
  points: number;
  weeks: number;
}

export interface TradeSide {
  ownerKey: string;
  name: string;
  teamName: string;
  received: TradePlayer[];
  points: number;
}

export interface Trade {
  id: string;
  year: number;
  week: number | null;
  date: number | null;
  winner: TradeSide;
  loser: TradeSide;
  margin: number;
  scoredWeeks: number;
  rank: number;
}

export interface OwnerTrades {
  count: number;
  wins: number;
  losses: number;
  best: Trade | null;
  bestNet: number | null;
  worst: Trade | null;
  netPoints: number;
}

export interface OwnerHighlights {
  bestTeam: BestTeam | null;
  bestPlayers: { qb: Mvp | null; flex: Mvp | null; waiver: Mvp | null };
}

export interface Records {
  generatedAt: string;
  trophies: Trophy[];
  podium: { ownerKey: string; titles: number[]; runnerUps: number[]; thirds: number[]; lastPlaces: number[] }[];
  careers: Career[];
  records: RecordDef[];
  h2h: { matrix: Record<string, Record<string, H2HCell>>; games: Record<string, H2HGame[]> };
  teamSeasons: TeamSeasonRank[];
  goat: GoatRow[];
  luck: LuckRow[];
  draft: { profiles: Record<string, DraftProfile>; facts: FunFact[]; steals: DraftValueRow[]; busts: DraftValueRow[]; greatest: DraftValueRow[]; draftsAnalyzed: number };
  funFacts: FunFact[];
  ownerHighlights: Record<string, OwnerHighlights>;
  topPlayerSeasons: Mvp[];
  waiver: { byYear: Mvp[]; allTime: Mvp[] };
  trades: { all: Trade[]; byOwner: Record<string, OwnerTrades>; seasonsCovered: number[] };
}

export interface Meta {
  leagueName: string;
  lastSynced: string;
  generatedAt: string;
  seasons: number[];
  firstSeason: number;
  currentSeason: number;
  currentSeasonComplete: boolean;
  currentWeek: number | null;
  isSample: boolean;
  coverage: Record<string, string>;
  screenshotsNeeded: Record<string, string[]>;
  warnings: { year: number; message: string }[];
  counts: { owners: number; games: number; facts: number; records: number };
}

/** Slim owner info that is safe to ship to client components. */
export interface OwnerLite {
  key: string;
  name: string;
  color: string | null;
  logo: string | null;
}

/* ---------- Weekly wrap-up, standings and playoff predictor (current season) ---------- */

export interface WeekStarter {
  name: string;
  position: string;
  proTeam: string;
  slot: string;
  points: number;
  projected: number | null;
  playerId: number | null;
}

export interface WeekSide {
  ownerKey: string;
  name: string;
  teamName: string;
  logo: string | null;
  score: number;
  projected: number | null;
  starters: WeekStarter[];
  benchPoints: number;
  topPlayer: { name: string; position: string; points: number; playerId: number | null } | null;
}

export interface WeekGame {
  matchupId: string;
  week: number;
  type: string;
  isPlayoff: boolean;
  isConsolation?: boolean;
  home: WeekSide;
  away: WeekSide;
  winnerKey: string | null;
  margin: number;
}

export interface WeekAward extends WeekStarter {
  ownerKey: string;
  ownerName: string;
  teamName: string;
  won: boolean;
  surplus: number | null;
  headshot?: string | null;
}

export interface WeekAwards {
  playerOfWeek?: WeekAward | null;
  qbOfWeek?: WeekAward | null;
  dud?: WeekAward | null;
  differenceMaker?: WeekAward | null;
}

export interface WeekSuperlatives {
  highScore?: { ownerKey: string; score: number; matchupId: string };
  lowScore?: { ownerKey: string; score: number; matchupId: string };
  blowout?: { matchupId: string; margin: number; winnerKey: string | null };
  closest?: { matchupId: string; margin: number; winnerKey: string | null };
  totalPoints?: number;
  avgScore?: number;
}

export interface StandingRow {
  ownerKey: string;
  name: string;
  teamName: string;
  logo: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  games: number;
  rank: number;
}

export interface PredictorRow {
  ownerKey: string;
  name: string;
  teamName: string;
  logo: string | null;
  currentWins: number;
  currentLosses: number;
  currentRank: number;
  projectedWins: number;
  projectedLosses: number;
  playoffOdds: number;
  titleOddsProxy: number;
  expectedFinish: number;
  strength: number;
  lineupValue: number;
  injured: string[];
  rank: number;
  previousRank: number | null;
  movement: number | null;
}

export interface Prediction {
  week: number;
  playoffTeamCount: number;
  rows: PredictorRow[];
  remainingGames: number;
  method: string;
}

export interface WeekRecap {
  week: number;
  isPlayoffWeek?: boolean;
  games: WeekGame[];
  awards: WeekAwards;
  superlatives: WeekSuperlatives;
  standings: StandingRow[];
}

export interface Weekly {
  year: number;
  regSeasonWeeks: number;
  playoffTeamCount: number | null;
  weeks: WeekRecap[];
  latestWeek: number | null;
  standings: StandingRow[];
  predictions: Record<string, Prediction>;
  playoffs: Playoffs | null;
  brackets: Record<string, Playoffs | null>;
}

/** Hand-written editorial for a week: the NFL wrap, per-game blurbs and award write-ups. */
export type FunFactSpot = "top" | "championship" | "games" | "consolation" | "bracket" | "nextUp" | "awards";

/** Narrative for a championship-week preview, shown at the top of the semifinal wrap-up. */
export interface ChampionshipContent {
  title: string;
  intro: string[];
  sides: Record<string, { photo: string; caption: string; heading: string; text: string[]; quote?: { lines: string[]; by: string } }>;
  keyPlayers?: Record<string, { name: string; pos: string; team: string; note: string }[]>;
  trivia?: { q: string; options: string[]; answer: number; explain: string }[];
  verdict?: string;
}

export interface WrapUp {
  year: number;
  week: number;
  headline: string;
  dek: string;
  published: string;
  nfl: { paragraphs: string[]; bullets: { label: string; text: string }[]; sources: { name: string; url: string }[] };
  games: Record<string, string>;
  awards: Partial<Record<"playerOfWeek" | "qbOfWeek" | "dud" | "differenceMaker", string>>;
  predictorNote?: string;
  /** Playoff weeks: analysis of next round's games, keyed "a|b" like Playoffs.matchups. */
  nextUp?: Record<string, string>;
  /** Playoff weeks: fun facts, each shown after the page section named by `at`. */
  funFacts?: { at: FunFactSpot; title: string; text: string }[];
  /** Semifinal week: a championship preview that leads the page. */
  championship?: ChampionshipContent;
  /** Optional override for the link-preview card only; the page itself never reads it. */
  preview?: {
    eyebrow?: string;
    headline?: string;
    sub?: string;
    cards?: { label: string; color?: string; name: string; meta: string; line: string; image?: string }[];
  };
}

/* ---------- Playoffs ---------- */

export interface PlayoffTeam {
  ownerKey: string;
  seed: number | null;
  name: string;
  teamName: string;
  logo: string | null;
  score?: number;
}

/** A bracket slot whose team isn't known yet. */
export interface PlayoffPlaceholder {
  placeholder: string;
}

export interface BracketGame {
  round: number;
  week: number;
  bye: false;
  matchupId: string | null;
  top: PlayoffTeam | PlayoffPlaceholder;
  bottom: PlayoffTeam | PlayoffPlaceholder;
  decided: boolean;
  winnerKey: string | null;
}

export interface BracketRound {
  index: number;
  name: string;
  week: number;
  games: BracketGame[];
  byes: PlayoffTeam[];
}

export interface SeedProfile {
  results: string;
  firstHalf: string;
  secondHalf: string;
  last5: string;
  longestWinStreak: number;
  streak: string;
  pfRank: number;
  ppg: number;
  vsPlayoffTeams: string;
  high: { score: number; week: number } | null;
  low: { score: number; week: number } | null;
  titles: number[];
  finals: number[];
  careerPlayoffRecord: string;
  playoffApps: number;
}

export interface PlayoffSeed extends PlayoffTeam {
  wins: number;
  losses: number;
  pointsFor: number;
  profile: SeedProfile;
}

export interface PlayoffOddsRow extends PlayoffTeam {
  projected: number;
  spread: number;
  semis?: number;
  final?: number;
  title: number;
}

export interface PlayoffMatchup {
  week: number;
  round: string;
  a: string;
  b: string;
  decided: boolean;
  aProjected: number;
  bProjected: number;
  aWinProb: number;
  h2h: {
    wins: number;
    losses: number;
    playoffWins: number;
    playoffLosses: number;
    thisSeason: { week: number; winnerKey: string | null; aScore: number; bScore: number }[];
  };
}

export interface Playoffs {
  year: number;
  teamCount: number;
  rounds: BracketRound[];
  thirdPlace: { week: number; teams: PlayoffTeam[]; decided: boolean; winnerKey: string | null; matchupId: string | null } | null;
  champion: PlayoffTeam | null;
  seeds: PlayoffSeed[];
  odds: PlayoffOddsRow[];
  matchups: PlayoffMatchup[];
  throughWeek: number | null;
  method: string;
}

/** Hand-written playoff preview: how each seed got in, the first-round matchups, and picks. */
export interface PlayoffPreview {
  year: number;
  headline: string;
  dek: string;
  published: string;
  intro: string[];
  seeds: Record<string, string>;
  matchups: Record<string, string>;
  predictions: { paragraphs: string[]; picks: { label: string; ownerKey: string; text: string }[]; champion: string };
}

export function isPlayoffTeam(t: PlayoffTeam | PlayoffPlaceholder): t is PlayoffTeam {
  return (t as PlayoffTeam).ownerKey !== undefined;
}
