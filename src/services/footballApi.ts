import type {
  ApiSettings,
  KeyMatchEvent,
  LeaderEntry,
  LeagueLeaders,
  LineupPlayer,
  MatchDetail,
  MatchItem,
  NewsArticle,
  PlayerCompetitionSplit,
  PlayerProfile,
  SquadPlayer,
  StandingGroup,
  TeamInfo,
  TeamLineup,
  TeamStatGroup,
} from '../types/football';

const SETTINGS_KEY = 'pitchpulse_api_settings_v1';

export const DEFAULT_SETTINGS: ApiSettings = {
  autoRefreshSeconds: 60,
  provider: 'espn-free',
  apiKey: '',
};

export function loadApiSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveApiSettings(settings: ApiSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function formatDateYYYYMMDD(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeMatch(event: any, leagueCode: string): MatchItem | null {
  const comp = event?.competitions?.[0];
  if (!comp) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const competitors: any[] = comp.competitors || [];
  const home = competitors.find((c) => c.homeAway === 'home') || competitors[0];
  const away = competitors.find((c) => c.homeAway === 'away') || competitors[1];
  if (!home || !away) return null;

  const statusType = event.status?.type || comp.status?.type || {};

  return {
    id: String(event.id),
    leagueCode,
    date: event.date,
    name: event.name || `${home.team?.displayName} vs ${away.team?.displayName}`,
    venue: comp.venue?.fullName || comp.venue?.address?.city || '',
    status: {
      state: statusType.state || 'pre',
      completed: Boolean(statusType.completed),
      detail: statusType.shortDetail || statusType.detail || '',
      clock: event.status?.displayClock || '',
    },
    home: {
      id: String(home.team?.id || ''),
      name: home.team?.displayName || home.team?.name || 'Home',
      shortName: home.team?.shortDisplayName || home.team?.abbreviation || '',
      logo: home.team?.logo || '',
      score: home.score != null && home.score !== '' ? Number(home.score) : null,
      form: home.form || '',
      winner: Boolean(home.winner),
    },
    away: {
      id: String(away.team?.id || ''),
      name: away.team?.displayName || away.team?.name || 'Away',
      shortName: away.team?.shortDisplayName || away.team?.abbreviation || '',
      logo: away.team?.logo || '',
      score: away.score != null && away.score !== '' ? Number(away.score) : null,
      form: away.form || '',
      winner: Boolean(away.winner),
    },
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeSummary(summaryJson: any): MatchDetail {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rosters: TeamLineup[] = (summaryJson?.rosters || []).map((r: any) => {
    const team = r.team || {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const entries: LineupPlayer[] = (r.roster || []).map((p: any) => ({
      id: String(p.athlete?.id || ''),
      name: p.athlete?.displayName || p.athlete?.shortName || 'Unknown',
      jersey: p.jersey || '',
      position: p.position?.abbreviation || p.position?.name || '',
      headshot: p.athlete?.headshot?.href || '',
      starter: Boolean(p.starter),
      subbedIn: Boolean(p.subbedIn),
      subbedOut: Boolean(p.subbedOut),
      formationPlace: p.formationPlace != null ? Number(p.formationPlace) : null,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      stats: (p.stats || []).reduce((acc: Record<string, number | string>, s: any) => {
        if (s.name && s.value != null) acc[s.name] = s.value;
        return acc;
      }, {}),
    }));

    return {
      teamId: String(team.id || ''),
      teamName: team.displayName || team.name || '',
      homeAway: r.homeAway || '',
      formation: r.formation || '',
      starters: entries.filter((e) => e.starter),
      substitutes: entries.filter((e) => !e.starter),
    };
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const keyEvents: KeyMatchEvent[] = (summaryJson?.keyEvents || []).map((ev: any) => ({
    id: String(ev.id || Math.random()),
    type: ev.type?.text || '',
    clock: ev.clock?.displayValue || '',
    teamId: String(ev.team?.id || ''),
    teamName: ev.team?.displayName || '',
    text: ev.text || ev.shortText || '',
    scoringPlay: Boolean(ev.scoringPlay),
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const teamStats: TeamStatGroup[] = (summaryJson?.boxscore?.teams || []).map((t: any) => ({
    teamId: String(t.team?.id || ''),
    teamName: t.team?.displayName || '',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    statistics: (t.statistics || []).map((s: any) => ({
      name: s.name || '',
      label: s.label || s.name || '',
      value: s.displayValue || '',
    })),
  }));

  return { rosters, keyEvents, teamStats };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeStandings(standingsJson: any): StandingGroup[] {
  const children = standingsJson?.children || [];
  const groups: StandingGroup[] = [];

  for (const child of children) {
    const entries = child.standings?.entries || [];
    if (!entries.length) continue;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = entries.map((entry: any, idx: number) => {
      const statsMap: Record<string, number | string> = {};
      for (const s of entry.stats || []) {
        statsMap[s.name] = s.value ?? s.displayValue;
      }
      return {
        rank: Number(statsMap.rank ?? idx + 1),
        teamId: String(entry.team?.id || ''),
        teamName: entry.team?.displayName || entry.team?.name || '',
        shortName: entry.team?.shortDisplayName || entry.team?.abbreviation || '',
        logo: entry.team?.logos?.[0]?.href || '',
        played: Number(statsMap.gamesPlayed ?? 0),
        won: Number(statsMap.wins ?? 0),
        drawn: Number(statsMap.ties ?? 0),
        lost: Number(statsMap.losses ?? 0),
        gf: Number(statsMap.pointsFor ?? 0),
        ga: Number(statsMap.pointsAgainst ?? 0),
        gd: Number(statsMap.pointDifferential ?? 0),
        points: Number(statsMap.points ?? 0),
        note: entry.note?.description || '',
        noteColor: entry.note?.color || '',
      };
    });

    rows.sort((a: { rank: number }, b: { rank: number }) => a.rank - b.rank);
    groups.push({
      name: child.name || standingsJson.name || 'Standings',
      rows,
    });
  }

  return groups;
}

export interface SnapshotBundle {
  updatedAt: string | null;
  matches: MatchItem[];
  details: Record<string, MatchDetail>;
  standings: Record<string, StandingGroup[]>;
  teams: Record<string, TeamInfo[]>;
  leaders: Record<string, LeagueLeaders>;
  news: NewsArticle[];
}

export async function loadStaticSnapshots(): Promise<SnapshotBundle> {
  const v = Date.now();
  const [mRes, sRes, tRes, nRes, lRes] = await Promise.allSettled([
    fetch(`./data/matches.json?v=${v}`).then((r) => (r.ok ? r.json() : null)),
    fetch(`./data/standings.json?v=${v}`).then((r) => (r.ok ? r.json() : null)),
    fetch(`./data/teams.json?v=${v}`).then((r) => (r.ok ? r.json() : null)),
    fetch(`./data/news.json?v=${v}`).then((r) => (r.ok ? r.json() : null)),
    fetch(`./data/leaders.json?v=${v}`).then((r) => (r.ok ? r.json() : null)),
  ]);

  const mVal = mRes.status === 'fulfilled' ? mRes.value : null;
  const sVal = sRes.status === 'fulfilled' ? sRes.value : null;
  const tVal = tRes.status === 'fulfilled' ? tRes.value : null;
  const nVal = nRes.status === 'fulfilled' ? nRes.value : null;
  const lVal = lRes.status === 'fulfilled' ? lRes.value : null;

  return {
    updatedAt: mVal?.updatedAt || sVal?.updatedAt || null,
    matches: mVal?.matches || [],
    details: mVal?.details || {},
    standings: sVal?.leagues || {},
    teams: tVal?.leagues || {},
    leaders: lVal?.leagues || {},
    news: nVal?.articles || [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractNearbyMatchdayDates(calendar: any[], leagueCode: string, anchorIso: string | undefined): string[] {
  if (!Array.isArray(calendar) || !calendar.length) return [];
  const anchorMs = anchorIso ? new Date(anchorIso).getTime() : Date.now();
  const unique = new Map<string, { ymd: string; ms: number }>();

  const addMs = (ms: number) => {
    if (Number.isNaN(ms)) return;
    const ymd = formatDateYYYYMMDD(new Date(ms));
    unique.set(ymd, { ymd, ms });
  };

  for (const c of calendar) {
    if (typeof c === 'string') {
      addMs(new Date(c).getTime());
    } else if (Array.isArray(c?.entries) && c.entries.length > 0) {
      const isSummerTournament = leagueCode === 'fifa.world' || leagueCode === 'uefa.euro';
      for (const entry of c.entries) {
        const sMs = new Date(entry.startDate).getTime();
        const eMs = new Date(entry.endDate).getTime();
        if (Number.isNaN(sMs) || Number.isNaN(eMs)) continue;
        const minMs = isSummerTournament ? Math.max(sMs, anchorMs - 25 * 86400_000) : Math.max(sMs, anchorMs - 28 * 86400_000);
        const maxMs = isSummerTournament ? Math.min(eMs, anchorMs + 7 * 86400_000) : Math.min(eMs, anchorMs + 42 * 86400_000);
        for (let t = minMs; t <= maxMs; t += 86400_000) {
          const dow = new Date(t).getUTCDay();
          if (!isSummerTournament && (leagueCode === 'uefa.champions' || leagueCode === 'uefa.europa')) {
            if (dow !== 2 && dow !== 3 && dow !== 4) continue;
          }
          addMs(t);
        }
      }
    } else if (c?.value && /^\d{4}-\d{2}-\d{2}/.test(String(c.value))) {
      addMs(new Date(c.value).getTime());
    } else if (c?.startDate) {
      addMs(new Date(c.startDate).getTime());
    }
  }

  const sorted = Array.from(unique.values()).sort((a, b) => a.ms - b.ms);
  const past = sorted.filter((x) => x.ms < anchorMs - 43200_000).slice(-10);
  const future = sorted.filter((x) => x.ms >= anchorMs - 43200_000).slice(0, 8);
  return [...past, ...future].map((x) => x.ymd);
}

export async function fetchLeagueScoreboardQuick(leagueCode: string): Promise<MatchItem[]> {
  const res = await fetch(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/scoreboard?_t=${Date.now()}`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.events || []).map((ev: any) => normalizeMatch(ev, leagueCode)).filter(Boolean) as MatchItem[];
}

export async function fetchLeagueScoreboardByDate(
  leagueCode: string,
  ymd: string
): Promise<MatchItem[]> {
  const res = await fetch(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/scoreboard?dates=${ymd}&_t=${Date.now()}`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.events || []).map((ev: any) => normalizeMatch(ev, leagueCode)).filter(Boolean) as MatchItem[];
}

export async function fetchLeagueMatchesLive(leagueCode: string): Promise<MatchItem[]> {
  const res = await fetch(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/scoreboard?_t=${Date.now()}`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const initial = await res.json();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const eventMap = new Map<string, any>();
  for (const ev of initial.events || []) eventMap.set(String(ev.id), ev);

  const anchor = initial.day?.date || initial.events?.[0]?.date;
  const calendar = initial.leagues?.[0]?.calendar || [];
  const ymds = extractNearbyMatchdayDates(calendar, leagueCode, anchor);

  if (ymds.length) {
    const results = await Promise.allSettled(
      ymds.map((ymd) =>
        fetch(
          `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/scoreboard?dates=${ymd}`
        ).then((r) => (r.ok ? r.json() : null))
      )
    );
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value?.events) {
        for (const ev of r.value.events) {
          eventMap.set(String(ev.id), ev);
        }
      }
    }
  }

  return Array.from(eventMap.values())
    .map((ev) => normalizeMatch(ev, leagueCode))
    .filter(Boolean) as MatchItem[];
}

export async function fetchLeagueStandingsLive(leagueCode: string): Promise<StandingGroup[]> {
  const res = await fetch(
    `https://site.api.espn.com/apis/v2/sports/soccer/${leagueCode}/standings`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return normalizeStandings(data);
}

export async function fetchLeagueTeamsLive(leagueCode: string): Promise<TeamInfo[]> {
  const res = await fetch(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/teams`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const teams = data.sports?.[0]?.leagues?.[0]?.teams || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return teams.map((item: any) => {
    const t = item.team || item;
    return {
      id: String(t.id || ''),
      name: t.displayName || t.name || '',
      shortName: t.shortDisplayName || t.abbreviation || '',
      abbreviation: t.abbreviation || '',
      logo: t.logos?.[0]?.href || '',
      color: t.color ? `#${t.color}` : '#10b981',
      venue: t.venue?.fullName || '',
    };
  });
}

export async function fetchMatchDetailLive(leagueCode: string, matchId: string): Promise<MatchDetail> {
  const res = await fetch(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/summary?event=${matchId}&_t=${Date.now()}`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return normalizeSummary(data);
}

export async function fetchTeamRosterLive(leagueCode: string, teamId: string): Promise<SquadPlayer[]> {
  const res = await fetch(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/teams/${teamId}/roster`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const athletes = data.athletes || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return athletes.map((a: any) => ({
    id: String(a.id || ''),
    name: a.fullName || a.displayName || '',
    jersey: a.jersey || '',
    position: a.position?.abbreviation || a.position?.name || '',
    age: a.age != null ? Number(a.age) : undefined,
    nationality: a.citizenship || a.flag?.alt || '',
    height: a.displayHeight || '',
    headshot: a.headshot?.href || '',
  }));
}

export async function fetchLeagueNewsLive(leagueCode: string): Promise<NewsArticle[]> {
  const res = await fetch(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/news`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.articles || []).slice(0, 12).map((a: any, idx: number) => ({
    id: `espn-${leagueCode}-${a.dataSourceIdentifier || a.id || idx}`,
    title: a.headline || '',
    summary: a.description || '',
    url: a.links?.web?.href || '',
    image: a.images?.[0]?.url || '',
    published: a.published || new Date().toISOString(),
    source: 'ESPN FC',
    leagueCode,
  }));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeLeagueLeaders(statsJson: any, leagueCode: string): LeagueLeaders {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cats: any[] = statsJson?.stats || [];
  const parseList = (catName: string): LeaderEntry[] => {
    const cat = cats.find((c) => c.name === catName);
    if (!cat || !Array.isArray(cat.leaders)) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return cat.leaders.slice(0, 35).map((item: any, idx: number) => {
      const ath = item.athlete || {};
      const team = ath.team || {};
      const shortVal = String(item.shortDisplayValue || item.displayValue || '');
      const mMatch = shortVal.match(/(?:Matches|M):\s*(\d+)/i);
      const gMatch = shortVal.match(/(?:Goals|G):\s*(\d+)/i);
      const aMatch = shortVal.match(/(?:Assists|A):\s*(\d+)/i);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const statsArr: any[] = Array.isArray(ath.statistics) ? ath.statistics : [];
      const findStat = (name: string): number | null => {
        const found = statsArr.find((s) => s.name === name);
        return found?.value != null ? Number(found.value) : null;
      };
      const matches = findStat('appearances') ?? (mMatch ? Number(mMatch[1]) : 0);
      const goals =
        findStat('totalGoals') ??
        (gMatch ? Number(gMatch[1]) : catName === 'goalsLeaders' ? Number(item.value ?? 0) : 0);
      const assists =
        findStat('goalAssists') ??
        (aMatch ? Number(aMatch[1]) : catName === 'assistsLeaders' ? Number(item.value ?? 0) : 0);

      return {
        rank: idx + 1,
        playerId: String(ath.id || ''),
        playerName: ath.displayName || ath.shortName || 'Unknown',
        teamId: String(team.id || ''),
        teamName: team.displayName || team.name || '',
        teamLogo: team.logos?.[0]?.href || team.logo || '',
        leagueCode,
        matches,
        goals,
        assists,
        value: Number(item.value ?? (catName === 'goalsLeaders' ? goals : assists)),
      };
    });
  };

  return {
    goals: parseList('goalsLeaders'),
    assists: parseList('assistsLeaders'),
  };
}

export async function fetchLeagueLeadersLive(leagueCode: string): Promise<LeagueLeaders> {
  const res = await fetch(
    `https://site.web.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/statistics?_t=${Date.now()}`
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return normalizeLeagueLeaders(data, leagueCode);
}

const playerProfileCache = new Map<string, PlayerProfile>();

export async function fetchPlayerProfileLive(playerId: string): Promise<PlayerProfile> {
  const cached = playerProfileCache.get(playerId);
  if (cached) return cached;

  const [ovRes, bioRes] = await Promise.allSettled([
    fetch(`https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/${playerId}/overview`).then((r) =>
      r.ok ? r.json() : null
    ),
    fetch(`https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/${playerId}`).then((r) =>
      r.ok ? r.json() : null
    ),
  ]);

  const ov = ovRes.status === 'fulfilled' ? ovRes.value : null;
  const bio = bioRes.status === 'fulfilled' ? bioRes.value?.athlete : null;

  const statNames: string[] = ov?.statistics?.names || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawSplits: any[] = ov?.statistics?.splits || [];
  const isGoalkeeper =
    statNames.includes('saves') ||
    statNames.includes('cleanSheet') ||
    /goal/i.test(String(bio?.position?.displayName || ''));

  const splits: PlayerCompetitionSplit[] = rawSplits.map((sp) => {
    const statsMap: Record<string, number> = {};
    const vals: string[] = sp.stats || [];
    statNames.forEach((n, i) => {
      const parsed = Number(vals[i]);
      statsMap[n] = Number.isFinite(parsed) ? parsed : 0;
    });
    return {
      competition: sp.displayName || sp.leagueSlug || '',
      leagueSlug: sp.leagueSlug || '',
      stats: statsMap,
    };
  });

  const profile: PlayerProfile = {
    id: playerId,
    name: bio?.displayName || bio?.fullName || '',
    jersey: bio?.jersey || undefined,
    position: bio?.position?.displayName || bio?.position?.abbreviation || undefined,
    teamName: bio?.team?.displayName || undefined,
    teamLogo: bio?.team?.logos?.[0]?.href || undefined,
    age: bio?.age != null ? Number(bio.age) : undefined,
    height: bio?.displayHeight || undefined,
    weight: bio?.displayWeight || undefined,
    nationality: bio?.citizenship || undefined,
    isGoalkeeper,
    splits,
  };

  if (profile.splits.length > 0 || profile.name) {
    playerProfileCache.set(playerId, profile);
  }
  return profile;
}
