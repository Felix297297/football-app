export type Lang = 'zh-HK' | 'en' | 'ja';

export type LeagueCategory = 'top5' | 'uefa' | 'intl';

export type NavTab = 'matches' | 'standings' | 'leaders' | 'teams' | 'news' | 'rules';

export interface LeagueConfig {
  code: string;
  category: LeagueCategory;
  countryCode: string;
  accent: string;
  name: Record<Lang, string>;
  shortName: Record<Lang, string>;
  rules: Record<
    Lang,
    {
      format: string;
      teamsCount: string;
      matchdays: string;
      pointsSystem: string;
      tiebreakers: string[];
      qualificationZones: Array<{ label: string; color: string; spots: string }>;
      seasonWindow: string;
    }
  >;
}

export interface MatchTeamSide {
  id: string;
  name: string;
  shortName: string;
  logo: string;
  score: number | null;
  form: string;
  winner: boolean;
}

export interface MatchItem {
  id: string;
  leagueCode: string;
  date: string;
  name: string;
  venue: string;
  status: {
    state: 'pre' | 'in' | 'post' | string;
    completed: boolean;
    detail: string;
    clock: string;
  };
  home: MatchTeamSide;
  away: MatchTeamSide;
}

export interface LineupPlayer {
  id: string;
  name: string;
  jersey: string;
  position: string;
  headshot?: string;
  starter: boolean;
  subbedIn: boolean;
  subbedOut: boolean;
  formationPlace: number | null;
  stats: Record<string, number | string>;
}

export interface TeamLineup {
  teamId: string;
  teamName: string;
  homeAway: string;
  formation: string;
  starters: LineupPlayer[];
  substitutes: LineupPlayer[];
}

export interface KeyMatchEvent {
  id: string;
  type: string;
  clock: string;
  teamId: string;
  teamName: string;
  text: string;
  scoringPlay: boolean;
}

export interface TeamStatGroup {
  teamId: string;
  teamName: string;
  statistics: Array<{ name: string; label: string; value: string }>;
}

export interface MatchDetail {
  rosters: TeamLineup[];
  keyEvents: KeyMatchEvent[];
  teamStats: TeamStatGroup[];
}

export interface StandingRow {
  rank: number;
  teamId: string;
  teamName: string;
  shortName: string;
  logo: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  note: string;
  noteColor: string;
}

export interface StandingGroup {
  name: string;
  rows: StandingRow[];
}

export interface TeamInfo {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  logo: string;
  color: string;
  venue: string;
}

export interface SquadPlayer {
  id: string;
  name: string;
  jersey: string;
  position: string;
  age?: number;
  nationality?: string;
  height?: string;
  headshot?: string;
  appearances?: number;
  goals?: number;
  assists?: number;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  image: string;
  published: string;
  source: string;
  leagueCode: string;
}

export interface FavoriteTeam {
  id: string;
  name: string;
  logo: string;
  leagueCode: string;
}

export interface LeaderEntry {
  rank: number;
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
  leagueCode: string;
  matches: number;
  goals: number;
  assists: number;
  value: number;
}

export interface GoalkeeperLeaderEntry {
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
  leagueCode: string;
  matches: number;
  saves: number;
  goalsConceded: number;
  cleanSheets: number;
  savePct: number;
  goalsPrevented: number;
}

export interface LeagueLeaders {
  goals: LeaderEntry[];
  assists: LeaderEntry[];
  goalkeepers?: GoalkeeperLeaderEntry[];
}

export interface PlayerCompetitionSplit {
  competition: string;
  leagueSlug: string;
  stats: Record<string, number>;
}

export interface PlayerProfile {
  id: string;
  name: string;
  jersey?: string;
  position?: string;
  teamName?: string;
  teamLogo?: string;
  age?: number;
  height?: string;
  weight?: string;
  nationality?: string;
  isGoalkeeper: boolean;
  splits: PlayerCompetitionSplit[];
}

export interface SelectedPlayerSeed {
  id: string;
  name: string;
  jersey?: string;
  position?: string;
  headshot?: string;
  teamName?: string;
  teamLogo?: string;
  age?: number;
  nationality?: string;
}

export interface ApiSettings {
  autoRefreshSeconds: number;
  provider: 'espn-free' | 'api-football' | 'football-data';
  apiKey: string;
}
