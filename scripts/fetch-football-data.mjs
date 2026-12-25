import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'data');

const LEAGUES = [
  { code: 'eng.1', name: 'Premier League', category: 'top5' },
  { code: 'esp.1', name: 'La Liga', category: 'top5' },
  { code: 'ger.1', name: 'Bundesliga', category: 'top5' },
  { code: 'ita.1', name: 'Serie A', category: 'top5' },
  { code: 'fra.1', name: 'Ligue 1', category: 'top5' },
  { code: 'uefa.champions', name: 'UEFA Champions League', category: 'uefa' },
  { code: 'uefa.europa', name: 'UEFA Europa League', category: 'uefa' },
  { code: 'fifa.world', name: 'FIFA World Cup', category: 'intl' },
  { code: 'uefa.nations', name: 'UEFA Nations League', category: 'intl' },
  { code: 'uefa.euro', name: 'UEFA Euro', category: 'intl' },
  { code: 'fifa.friendly', name: 'International Friendlies', category: 'intl' },
];

const USER_AGENT = 'PitchPulse-Football-Updater/1.0 (+https://github.com)';

function formatDateYYYYMMDD(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function extractAllMatchdayDates(calendar, leagueCode, anchorIso) {
  if (!Array.isArray(calendar) || !calendar.length) return [];
  const anchorMs = anchorIso ? new Date(anchorIso).getTime() : Date.now();
  const unique = new Map();

  const addMs = (ms) => {
    if (Number.isNaN(ms)) return;
    const ymd = formatDateYYYYMMDD(new Date(ms));
    unique.set(ymd, { ymd, ms });
  };

  for (const c of calendar) {
    if (typeof c === 'string') {
      addMs(new Date(c).getTime());
    } else if (Array.isArray(c?.entries) && c.entries.length > 0) {
      // Nested tournament stages (World Cup, Euro, UCL, UEL)
      for (const entry of c.entries) {
        const sMs = new Date(entry.startDate).getTime();
        const eMs = new Date(entry.endDate).getTime();
        if (Number.isNaN(sMs) || Number.isNaN(eMs)) continue;
        // Clamp huge season spans around anchor
        const isSummerTournament = leagueCode === 'fifa.world' || leagueCode === 'uefa.euro';
        const isNationsLeague = leagueCode === 'uefa.nations';
        const minMs = isSummerTournament
          ? sMs
          : isNationsLeague
            ? Math.max(sMs, anchorMs - 58 * 86400_000)
            : Math.max(sMs, anchorMs - 42 * 86400_000);
        const maxMs = isSummerTournament
          ? Math.min(eMs, anchorMs + 7 * 86400_000)
          : isNationsLeague
            ? Math.min(eMs, anchorMs + 7 * 86400_000)
            : Math.min(eMs, anchorMs + 52 * 86400_000);
        for (let t = minMs; t <= maxMs; t += 86400_000) {
          const dow = new Date(t).getUTCDay(); // 0=Sun..6=Sat
          // UCL/UEL play Tue(2), Wed(3), Thu(4)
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
  if (leagueCode === 'fifa.world' || leagueCode === 'uefa.euro' || leagueCode === 'uefa.nations') {
    return sorted.map((x) => x.ymd);
  }
  const past = sorted.filter((x) => x.ms < anchorMs - 43200_000).slice(-12);
  const future = sorted.filter((x) => x.ms >= anchorMs - 43200_000).slice(0, 10);
  return [...past, ...future].map((x) => x.ymd);
}

async function fetchLeagueScoreboardWindow(leagueCode) {
  const initial = await fetchJson(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/scoreboard`
  );
  const anchor = initial.day?.date || initial.events?.[0]?.date;
  const calendar = initial.leagues?.[0]?.calendar || [];
  const ymds = extractAllMatchdayDates(calendar, leagueCode, anchor);

  const eventMap = new Map();
  for (const ev of initial.events || []) eventMap.set(String(ev.id), ev);

  // Fetch in clean batches of 12 concurrent requests
  for (let i = 0; i < ymds.length; i += 12) {
    const slice = ymds.slice(i, i + 12);
    const results = await Promise.allSettled(
      slice.map((ymd) =>
        fetchJson(
          `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/scoreboard?dates=${ymd}`
        )
      )
    );
    for (const r of results) {
      if (r.status === 'fulfilled') {
        for (const ev of r.value.events || []) {
          eventMap.set(String(ev.id), ev);
        }
      }
    }
  }

  return Array.from(eventMap.values());
}

async function fetchJson(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function normalizeMatch(event, leagueCode) {
  const comp = event.competitions?.[0];
  if (!comp) return null;
  const competitors = comp.competitors || [];
  const home = competitors.find((c) => c.homeAway === 'home') || competitors[0];
  const away = competitors.find((c) => c.homeAway === 'away') || competitors[1];
  if (!home || !away) return null;

  const statusType = event.status?.type || comp.status?.type || {};
  const state = statusType.state || 'pre'; // pre | in | post

  return {
    id: String(event.id),
    leagueCode,
    date: event.date,
    name: event.name || `${home.team?.displayName} vs ${away.team?.displayName}`,
    venue: comp.venue?.fullName || comp.venue?.address?.city || '',
    status: {
      state,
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

function normalizeSummary(summaryJson) {
  const rosters = (summaryJson.rosters || []).map((r) => {
    const team = r.team || {};
    const entries = (r.roster || []).map((p) => ({
      id: String(p.athlete?.id || ''),
      name: p.athlete?.displayName || p.athlete?.shortName || 'Unknown',
      jersey: p.jersey || '',
      position: p.position?.abbreviation || p.position?.name || '',
      headshot: p.athlete?.headshot?.href || '',
      starter: Boolean(p.starter),
      subbedIn: Boolean(p.subbedIn),
      subbedOut: Boolean(p.subbedOut),
      formationPlace: p.formationPlace != null ? Number(p.formationPlace) : null,
      stats: (p.stats || []).reduce((acc, s) => {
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

  const keyEvents = (summaryJson.keyEvents || []).map((ev) => ({
    id: String(ev.id || ''),
    type: ev.type?.text || '',
    clock: ev.clock?.displayValue || '',
    teamId: String(ev.team?.id || ''),
    teamName: ev.team?.displayName || '',
    text: ev.text || ev.shortText || '',
    scoringPlay: Boolean(ev.scoringPlay),
  }));

  const teamStats = (summaryJson.boxscore?.teams || []).map((t) => ({
    teamId: String(t.team?.id || ''),
    teamName: t.team?.displayName || '',
    statistics: (t.statistics || []).map((s) => ({
      name: s.name || '',
      label: s.label || s.name || '',
      value: s.displayValue || '',
    })),
  }));

  return {
    rosters,
    keyEvents,
    teamStats,
  };
}

function normalizeStandings(standingsJson) {
  const children = standingsJson.children || [];
  const groups = [];

  for (const child of children) {
    const entries = child.standings?.entries || [];
    if (!entries.length) continue;

    const rows = entries.map((entry, idx) => {
      const statsMap = {};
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

    rows.sort((a, b) => a.rank - b.rank);
    groups.push({
      name: child.name || standingsJson.name || 'Standings',
      rows,
    });
  }

  return groups;
}

function normalizeTeams(teamsJson) {
  const teams = teamsJson.sports?.[0]?.leagues?.[0]?.teams || [];
  return teams.map((item) => {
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

async function fetchLeagueGoalkeeperLeaders(leagueCode, teams) {
  if (!Array.isArray(teams) || !teams.length || leagueCode === 'fifa.friendly') return [];
  const gks = [];

  // Fetch team rosters in parallel batches of 14
  for (let i = 0; i < teams.length; i += 14) {
    const batch = teams.slice(i, i + 14);
    const results = await Promise.allSettled(
      batch.map(async (tm) => {
        const d = await fetchJson(
          `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/teams/${tm.id}/roster`,
          12000
        );
        return { tm, athletes: d.athletes || [] };
      })
    );
    for (const r of results) {
      if (r.status !== 'fulfilled') continue;
      const { tm, athletes } = r.value;
      for (const a of athletes) {
        const pos = String(a.position?.abbreviation || a.position?.name || '').toUpperCase();
        if (pos !== 'G' && pos !== 'GK' && !pos.includes('GOAL')) continue;
        const st = {};
        for (const cat of a.statistics?.splits?.categories || []) {
          for (const s of cat.stats || []) {
            st[s.name] = Number(s.value ?? 0);
          }
        }
        const matches = st.appearances || 0;
        const saves = st.saves || 0;
        const goalsConceded = st.goalsConceded || 0;
        if (matches <= 0 && saves <= 0) continue;
        gks.push({
          playerId: String(a.id || ''),
          playerName: a.displayName || a.fullName || 'Unknown',
          teamId: tm.id,
          teamName: tm.name,
          teamLogo: tm.logo || '',
          leagueCode,
          matches,
          saves,
          goalsConceded,
          cleanSheets: 0,
        });
      }
    }
  }

  if (!gks.length) return [];

  // Compute league baseline concession rate for Goals Prevented = Expected GA - Actual GA
  const totalSaves = gks.reduce((s, g) => s + g.saves, 0);
  const totalGA = gks.reduce((s, g) => s + g.goalsConceded, 0);
  const avgConcedeRate = totalSaves + totalGA > 0 ? totalGA / (totalSaves + totalGA) : 0.31;

  // Deduplicate by playerId (keeping highest appearances)
  const dedup = new Map();
  for (const g of gks) {
    const prev = dedup.get(g.playerId);
    if (!prev || g.matches > prev.matches) dedup.set(g.playerId, g);
  }
  const uniqueGks = Array.from(dedup.values()).map((g) => {
    const faced = g.saves + g.goalsConceded;
    const savePct = faced > 0 ? Number(((g.saves / faced) * 100).toFixed(1)) : 0;
    const goalsPrevented = Number((faced * avgConcedeRate - g.goalsConceded).toFixed(2));
    return { ...g, savePct, goalsPrevented };
  });

  // Fetch exact cleanSheets for top 20 active goalkeepers in this league via overview endpoint
  const topForCS = [...uniqueGks]
    .sort((a, b) => b.saves - a.saves || b.matches - a.matches)
    .slice(0, 20);

  for (let i = 0; i < topForCS.length; i += 10) {
    const chunk = topForCS.slice(i, i + 10);
    const csResults = await Promise.allSettled(
      chunk.map(async (gk) => {
        const ov = await fetchJson(
          `https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/${gk.playerId}/overview`,
          10000
        );
        const names = ov?.statistics?.names || [];
        const csIdx = names.indexOf('cleanSheet');
        if (csIdx < 0) return { id: gk.playerId, cs: 0 };
        const split = (ov?.statistics?.splits || []).find((sp) => sp.leagueSlug === leagueCode);
        const csVal = split ? Number(split.stats?.[csIdx] ?? 0) : 0;
        return { id: gk.playerId, cs: Number.isFinite(csVal) ? csVal : 0 };
      })
    );
    for (const r of csResults) {
      if (r.status === 'fulfilled') {
        const target = uniqueGks.find((g) => g.playerId === r.value.id);
        if (target) target.cleanSheets = r.value.cs;
      }
    }
  }

  return uniqueGks.sort((a, b) => b.saves - a.saves).slice(0, 30);
}

function normalizeLeaders(statsJson, leagueCode) {
  const cats = statsJson?.stats || [];
  const parseList = (catName) => {
    const cat = cats.find((c) => c.name === catName);
    if (!cat || !Array.isArray(cat.leaders)) return [];
    return cat.leaders.slice(0, 35).map((item, idx) => {
      const ath = item.athlete || {};
      const team = ath.team || {};
      const shortVal = String(item.shortDisplayValue || item.displayValue || '');
      const mMatch = shortVal.match(/(?:Matches|M):\s*(\d+)/i);
      const gMatch = shortVal.match(/(?:Goals|G):\s*(\d+)/i);
      const aMatch = shortVal.match(/(?:Assists|A):\s*(\d+)/i);
      const statsArr = Array.isArray(ath.statistics) ? ath.statistics : [];
      const findStat = (name) => {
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

function normalizeEspnNews(newsJson, leagueCode) {
  const articles = newsJson.articles || [];
  return articles.slice(0, 12).map((a, idx) => ({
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

function parseBbcRss(xml) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  let idx = 0;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const getTag = (tag) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      if (!m) return '';
      return m[1]
        .replace(/^<!\[CDATA\[/, '')
        .replace(/\]\]>$/, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .trim();
    };
    const imgMatch = block.match(/url="(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i);
    const title = getTag('title');
    const link = getTag('link');
    if (!title || !link) continue;
    const slug = link.split('?')[0].slice(-24).replace(/[^a-zA-Z0-9]/g, '');
    items.push({
      id: `bbc-${idx++}-${slug}`,
      title,
      summary: getTag('description'),
      url: link,
      image: imgMatch ? imgMatch[1] : '',
      published: getTag('pubDate') ? new Date(getTag('pubDate')).toISOString() : new Date().toISOString(),
      source: 'BBC Sport',
      leagueCode: 'global',
    });
  }
  return items.slice(0, 20);
}

async function main() {
  console.log('[PitchPulse] Starting football data fetch...');
  await fs.mkdir(OUT_DIR, { recursive: true });

  const allMatches = [];
  const matchDetails = {};
  const standingsByLeague = {};
  const teamsByLeague = {};
  const leadersByLeague = {};
  const newsPool = [];

  for (const league of LEAGUES) {
    console.log(`[PitchPulse] Fetching ${league.code} (${league.name})...`);
    const [sbRes, stRes, tmRes, nwRes, ldRes] = await Promise.allSettled([
      fetchLeagueScoreboardWindow(league.code),
      fetchJson(`https://site.api.espn.com/apis/v2/sports/soccer/${league.code}/standings`),
      fetchJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league.code}/teams`),
      fetchJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league.code}/news`),
      fetchJson(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${league.code}/statistics`),
    ]);

    if (sbRes.status === 'fulfilled') {
      const events = sbRes.value || [];
      const normalized = events.map((e) => normalizeMatch(e, league.code)).filter(Boolean);
      allMatches.push(...normalized);

      // Fetch lineups/details for live matches and most recent completed matches (up to 4 per league)
      const candidates = normalized
        .filter((m) => m.status.state === 'in' || m.status.state === 'post')
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 4);

      const detailResults = await Promise.allSettled(
        candidates.map(async (m) => {
          const sum = await fetchJson(
            `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.code}/summary?event=${m.id}`
          );
          return { id: m.id, detail: normalizeSummary(sum) };
        })
      );

      for (const dr of detailResults) {
        if (dr.status === 'fulfilled') {
          matchDetails[dr.value.id] = dr.value.detail;
        }
      }
    } else {
      console.warn(`  Scoreboard failed for ${league.code}: ${sbRes.reason?.message}`);
    }

    if (stRes.status === 'fulfilled') {
      standingsByLeague[league.code] = normalizeStandings(stRes.value);
    }

    if (tmRes.status === 'fulfilled') {
      teamsByLeague[league.code] = normalizeTeams(tmRes.value);
    }

    if (nwRes.status === 'fulfilled') {
      newsPool.push(...normalizeEspnNews(nwRes.value, league.code));
    }

    if (ldRes.status === 'fulfilled') {
      const normalized = normalizeLeaders(ldRes.value, league.code);
      const gks = await fetchLeagueGoalkeeperLeaders(league.code, teamsByLeague[league.code] || []);
      if (normalized.goals.length || normalized.assists.length || gks.length) {
        leadersByLeague[league.code] = { ...normalized, goalkeepers: gks };
      }
    } else if ((teamsByLeague[league.code] || []).length) {
      const gks = await fetchLeagueGoalkeeperLeaders(league.code, teamsByLeague[league.code] || []);
      if (gks.length) {
        leadersByLeague[league.code] = { goals: [], assists: [], goalkeepers: gks };
      }
    }
  }

  // Fetch BBC Sport Football RSS
  try {
    const bbcXml = await fetchText('https://feeds.bbci.co.uk/sport/football/rss.xml');
    newsPool.push(...parseBbcRss(bbcXml));
  } catch (err) {
    console.warn(`[PitchPulse] BBC RSS failed: ${err.message}`);
  }

  // Deduplicate news per leagueCode + URL/title and sort newest first
  const seenNews = new Set();
  const dedupedNews = [];
  for (const item of newsPool) {
    const key = `${item.leagueCode}:${(item.url || item.title).toLowerCase()}`;
    if (!item.title || seenNews.has(key)) continue;
    seenNews.add(key);
    dedupedNews.push(item);
  }
  dedupedNews.sort((a, b) => new Date(b.published).getTime() - new Date(a.published).getTime());

  // Sort matches by date
  allMatches.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const updatedAt = new Date().toISOString();
  const meta = {
    updatedAt,
    leagues: LEAGUES.map((l) => l.code),
    counts: {
      matches: allMatches.length,
      matchDetails: Object.keys(matchDetails).length,
      standingsLeagues: Object.keys(standingsByLeague).length,
      leadersLeagues: Object.keys(leadersByLeague).length,
      teams: Object.values(teamsByLeague).reduce((s, arr) => s + arr.length, 0),
      news: dedupedNews.length,
    },
  };

  async function writeJsonIfChanged(fileName, payload, pretty = false) {
    const filePath = path.join(OUT_DIR, fileName);
    const nextPayloadStr = JSON.stringify(payload);
    try {
      const existingRaw = await fs.readFile(filePath, 'utf8');
      const existingObj = JSON.parse(existingRaw);
      const { updatedAt: _ignored, ...existingPayload } = existingObj;
      if (JSON.stringify(existingPayload) === nextPayloadStr) {
        return false;
      }
    } catch {
      // File missing or unreadable; write fresh copy
    }
    const content = pretty
      ? JSON.stringify({ updatedAt, ...payload }, null, 2)
      : JSON.stringify({ updatedAt, ...payload });
    await fs.writeFile(filePath, content);
    return true;
  }

  const changedFlags = await Promise.all([
    writeJsonIfChanged('matches.json', { matches: allMatches, details: matchDetails }),
    writeJsonIfChanged('standings.json', { leagues: standingsByLeague }),
    writeJsonIfChanged('teams.json', { leagues: teamsByLeague }),
    writeJsonIfChanged('leaders.json', { leagues: leadersByLeague }),
    writeJsonIfChanged('news.json', { articles: dedupedNews.slice(0, 120) }),
  ]);

  if (changedFlags.some(Boolean)) {
    await fs.writeFile(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2));
    console.log('[PitchPulse] Updated snapshot files!', meta.counts);
  } else {
    console.log('[PitchPulse] No data changes detected, skipping snapshot rewrite.', meta.counts);
  }
}

main().catch((err) => {
  console.error('[PitchPulse] Fatal error:', err);
  process.exit(1);
});
