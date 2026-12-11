export interface PlayerEnrichedMeta {
  photo?: string;
  position?: string;
  checkedAt: number;
}

const CACHE_KEY = 'pitchpulse_player_meta_v2';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days for hits
const MISS_TTL_MS = 1000 * 60 * 5; // 5 minutes for misses/rate-limits

let memoryCache: Record<string, PlayerEnrichedMeta> | null = null;
const inflight = new Map<string, Promise<PlayerEnrichedMeta>>();
const teamPrefetched = new Set<string>();

function normalizeKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function loadCache(): Record<string, PlayerEnrichedMeta> {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    memoryCache = raw ? JSON.parse(raw) : {};
  } catch {
    memoryCache = {};
  }
  return memoryCache!;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const cache = loadCache();
      // Keep cache compact (max 1500 players)
      const entries = Object.entries(cache);
      if (entries.length > 1500) {
        entries.sort((a, b) => b[1].checkedAt - a[1].checkedAt);
        memoryCache = Object.fromEntries(entries.slice(0, 1200));
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(memoryCache));
    } catch {
      // Ignore quota errors
    }
  }, 500);
}

export function getCachedPlayerMeta(name: string): PlayerEnrichedMeta | undefined {
  const cache = loadCache();
  const entry = cache[normalizeKey(name)];
  if (!entry) return undefined;
  const ttl = entry.photo || entry.position ? CACHE_TTL_MS : MISS_TTL_MS;
  if (Date.now() - entry.checkedAt > ttl) return undefined;
  return entry;
}

function setCachedPlayerMeta(name: string, meta: PlayerEnrichedMeta) {
  const cache = loadCache();
  cache[normalizeKey(name)] = meta;
  scheduleSave();
}

// Concurrency-limited queue
const MAX_CONCURRENT = 5;
let activeCount = 0;
const queue: Array<() => void> = [];

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = () => {
      activeCount++;
      fn()
        .then(resolve, reject)
        .finally(() => {
          activeCount--;
          const next = queue.shift();
          if (next) next();
        });
    };
    if (activeCount < MAX_CONCURRENT) {
      run();
    } else {
      queue.push(run);
    }
  });
}

async function fetchFromTheSportsDb(name: string): Promise<{ photo?: string; position?: string }> {
  const query = encodeURIComponent(name.trim().replace(/\s+/g, '_'));
  const res = await fetch(
    `https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p=${query}`
  );
  if (!res.ok) return {};
  const data = await res.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const players: any[] = data?.player || [];
  if (!players.length) return {};

  // Prefer Soccer players matching the name
  const normTarget = normalizeKey(name);
  const match =
    players.find(
      (p) =>
        String(p.strSport || '').toLowerCase() === 'soccer' &&
        normalizeKey(p.strPlayer || '') === normTarget
    ) ||
    players.find((p) => String(p.strSport || '').toLowerCase() === 'soccer') ||
    players[0];

  if (!match) return {};
  return {
    photo: match.strCutout || match.strThumb || match.strRender || undefined,
    position: match.strPosition || undefined,
  };
}

async function fetchFromWikipedia(name: string): Promise<string | undefined> {
  const slug = encodeURIComponent(name.trim().replace(/\s+/g, '_'));
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`);
  if (!res.ok) return undefined;
  const data = await res.json();
  // Avoid disambiguation pages or non-football images
  if (data?.type === 'disambiguation') return undefined;
  const desc = String(data?.description || '').toLowerCase();
  if (desc && !desc.includes('football') && !desc.includes('soccer') && !desc.includes('goalkeeper')) {
    return undefined;
  }
  return data?.thumbnail?.source || undefined;
}

export async function prefetchTeamPlayersFromTsdb(teamName: string): Promise<Record<string, PlayerEnrichedMeta>> {
  const teamKey = normalizeKey(teamName);
  if (!teamKey || teamPrefetched.has(teamKey)) return {};
  teamPrefetched.add(teamKey);

  const enriched: Record<string, PlayerEnrichedMeta> = {};
  try {
    const tQuery = encodeURIComponent(teamName.trim().replace(/\s+/g, '_'));
    const teamRes = await fetch(
      `https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=${tQuery}`
    );
    if (!teamRes.ok) return {};
    const teamData = await teamRes.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const teams: any[] = teamData?.teams || [];
    const soccerTeam =
      teams.find((tm) => String(tm.strSport || '').toLowerCase() === 'soccer') || teams[0];
    if (!soccerTeam?.idTeam) return {};

    const rosterRes = await fetch(
      `https://www.thesportsdb.com/api/v1/json/123/lookup_all_players.php?id=${soccerTeam.idTeam}`
    );
    if (!rosterRes.ok) return {};
    const rosterData = await rosterRes.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const p of (rosterData?.player || []) as any[]) {
      if (!p.strPlayer) continue;
      const meta: PlayerEnrichedMeta = {
        photo: p.strCutout || p.strThumb || undefined,
        position: p.strPosition || undefined,
        checkedAt: Date.now(),
      };
      setCachedPlayerMeta(p.strPlayer, meta);
      enriched[normalizeKey(p.strPlayer)] = meta;
    }
  } catch {
    // Ignore network errors
  }
  return enriched;
}

export function enrichPlayer(name: string): Promise<PlayerEnrichedMeta> {
  const key = normalizeKey(name);
  if (!key) return Promise.resolve({ checkedAt: Date.now() });

  const cached = getCachedPlayerMeta(name);
  if (cached) return Promise.resolve(cached);

  const existing = inflight.get(key);
  if (existing) return existing;

  const task = enqueue(async () => {
    try {
      let result = await fetchFromTheSportsDb(name);
      // Try ascii-normalized name if diacritics didn't hit
      if (!result.photo && name !== normalizeKey(name)) {
        const asciiName = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (asciiName !== name) {
          const fallbackTsdb = await fetchFromTheSportsDb(asciiName);
          result = {
            photo: result.photo || fallbackTsdb.photo,
            position: result.position || fallbackTsdb.position,
          };
        }
      }

      if (!result.photo) {
        const wikiPhoto = await fetchFromWikipedia(name);
        if (wikiPhoto) result.photo = wikiPhoto;
      }

      const meta: PlayerEnrichedMeta = {
        photo: result.photo,
        position: result.position,
        checkedAt: Date.now(),
      };
      setCachedPlayerMeta(name, meta);
      return meta;
    } catch {
      const meta: PlayerEnrichedMeta = { checkedAt: Date.now() };
      setCachedPlayerMeta(name, meta);
      return meta;
    } finally {
      inflight.delete(key);
    }
  });

  inflight.set(key, task);
  return task;
}
