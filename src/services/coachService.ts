export interface CoachInfo {
  name: string;
  hkName?: string;
  jaName?: string;
  photo?: string;
  age?: number;
  nationality?: string;
  appointedYear?: string;
  checkedAt: number;
}

const CACHE_KEY = 'pitchpulse_coaches_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const MISS_TTL_MS = 1000 * 60 * 15; // 15 minutes

let memoryCache: Record<string, CoachInfo | null> | null = null;
const inflight = new Map<string, Promise<CoachInfo | null>>();

function normalizeKey(teamName: string, isIntl: boolean): string {
  const base = (teamName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  return `${isIntl ? 'intl' : 'club'}:${base}`;
}

function loadCache(): Record<string, CoachInfo | null> {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    memoryCache = raw ? JSON.parse(raw) : {};
  } catch {
    memoryCache = {};
  }
  return memoryCache!;
}

function saveCache() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(loadCache()));
  } catch {
    // ignore quota errors
  }
}

export function isInternationalLeague(leagueCode: string): boolean {
  return (
    leagueCode.startsWith('fifa.') ||
    leagueCode === 'uefa.euro' ||
    leagueCode === 'uefa.nations'
  );
}

export function getCachedCoach(teamName: string, leagueCode: string): CoachInfo | null | undefined {
  const key = normalizeKey(teamName, isInternationalLeague(leagueCode));
  const cache = loadCache();
  if (!(key in cache)) return undefined;
  const entry = cache[key];
  if (!entry) return null;
  const ttl = entry.name ? CACHE_TTL_MS : MISS_TTL_MS;
  if (Date.now() - entry.checkedAt > ttl) return undefined;
  return entry;
}

function calcAge(dobIso: string | undefined): number | undefined {
  if (!dobIso) return undefined;
  const m = dobIso.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return undefined;
  const birth = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return age > 18 && age < 100 ? age : undefined;
}

const CLUB_TITLE_OVERRIDES: Record<string, string> = {
  'arsenal': 'Arsenal F.C.',
  'chelsea': 'Chelsea F.C.',
  'liverpool': 'Liverpool F.C.',
  'manchester city': 'Manchester City F.C.',
  'manchester united': 'Manchester United F.C.',
  'tottenham hotspur': 'Tottenham Hotspur F.C.',
  'newcastle united': 'Newcastle United F.C.',
  'aston villa': 'Aston Villa F.C.',
  'west ham united': 'West Ham United F.C.',
  'everton': 'Everton F.C.',
  'fulham': 'Fulham F.C.',
  'brentford': 'Brentford F.C.',
  'crystal palace': 'Crystal Palace F.C.',
  'nottingham forest': 'Nottingham Forest F.C.',
  'wolverhampton wanderers': 'Wolverhampton Wanderers F.C.',
  'afc bournemouth': 'AFC Bournemouth',
  'brighton & hove albion': 'Brighton & Hove Albion F.C.',
  'leeds united': 'Leeds United F.C.',
  'sunderland': 'Sunderland A.F.C.',
  'ipswich town': 'Ipswich Town F.C.',
  'hull city': 'Hull City A.F.C.',
  'coventry city': 'Coventry City F.C.',
  'real madrid': 'Real Madrid CF',
  'barcelona': 'FC Barcelona',
  'atletico madrid': 'Atlético Madrid',
  'athletic club': 'Athletic Bilbao',
  'bayern munich': 'FC Bayern Munich',
  'borussia dortmund': 'Borussia Dortmund',
  'bayer leverkusen': 'Bayer 04 Leverkusen',
  'inter milan': 'Inter Milan',
  'internazionale': 'Inter Milan',
  'ac milan': 'AC Milan',
  'juventus': 'Juventus FC',
  'napoli': 'SSC Napoli',
  'as roma': 'AS Roma',
  'lazio': 'SS Lazio',
  'atalanta': 'Atalanta BC',
  'fiorentina': 'ACF Fiorentina',
  'paris saint-germain': 'Paris Saint-Germain F.C.',
  'marseille': 'Olympique de Marseille',
  'lyon': 'Olympique Lyonnais',
  'as monaco': 'AS Monaco FC',
  'lille': 'Lille OSC',
};

async function resolveTeamQid(teamName: string, isIntl: boolean): Promise<string | null> {
  const clean = teamName.trim();
  const ascii = clean.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const candidates = isIntl
    ? [`${clean} national football team`, `${clean} men's national soccer team`]
    : [
        ...(CLUB_TITLE_OVERRIDES[ascii] ? [CLUB_TITLE_OVERRIDES[ascii]] : []),
        `${clean} F.C.`,
        clean,
      ];

  const uniqueCandidates = Array.from(new Set(candidates));
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&prop=pageprops|description&redirects=1&format=json&origin=*&titles=' +
    encodeURIComponent(uniqueCandidates.join('|'));

  const res = await fetch(url);
  if (res.ok) {
    const data = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pages = Object.values(data.query?.pages || {}) as any[];
    for (const p of pages) {
      if (p.missing || !p.pageprops?.wikibase_item) continue;
      const desc = String(p.description || '').toLowerCase();
      if (
        !desc ||
        desc.includes('football') ||
        desc.includes('soccer') ||
        desc.includes('sport') ||
        desc.includes('club') ||
        desc.includes('team')
      ) {
        return p.pageprops.wikibase_item;
      }
    }
  }

  // Search fallback
  const searchQuery = encodeURIComponent(
    isIntl ? `${clean} national football team` : `${clean} football club`
  );
  const sRes = await fetch(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${searchQuery}&srlimit=1&format=json&origin=*`
  );
  if (!sRes.ok) return null;
  const sData = await sRes.json();
  const title = sData.query?.search?.[0]?.title;
  if (!title) return null;

  const pRes = await fetch(
    `https://en.wikipedia.org/w/api.php?action=query&prop=pageprops&redirects=1&format=json&origin=*&titles=${encodeURIComponent(title)}`
  );
  if (!pRes.ok) return null;
  const pData = await pRes.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const firstPage = Object.values(pData.query?.pages || {})[0] as any;
  return firstPage?.pageprops?.wikibase_item || null;
}

export async function fetchTeamCoachLive(
  teamName: string,
  leagueCode: string
): Promise<CoachInfo | null> {
  if (!teamName) return null;
  const isIntl = isInternationalLeague(leagueCode);
  const key = normalizeKey(teamName, isIntl);

  const cached = getCachedCoach(teamName, leagueCode);
  if (cached !== undefined) return cached;

  const existing = inflight.get(key);
  if (existing) return existing;

  const task = (async (): Promise<CoachInfo | null> => {
    try {
      const teamQid = await resolveTeamQid(teamName, isIntl);
      if (!teamQid) return null;

      // Get P286 (head coach) claims from Wikidata
      const teamWdRes = await fetch(
        `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${teamQid}&props=claims&format=json&origin=*`
      );
      if (!teamWdRes.ok) return null;
      const teamWd = await teamWdRes.json();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const claims: any[] = teamWd.entities?.[teamQid]?.claims?.P286 || [];
      if (!claims.length) return null;

      const activeClaims = claims.filter((c) => !c.qualifiers?.P582);
      const sortByStartDesc = (list: typeof claims) =>
        [...list].sort((a, b) => {
          const ta = a.qualifiers?.P580?.[0]?.datavalue?.value?.time || '';
          const tb = b.qualifiers?.P580?.[0]?.datavalue?.value?.time || '';
          return tb.localeCompare(ta);
        });

      const chosen =
        claims.find((c) => c.rank === 'preferred') ||
        sortByStartDesc(activeClaims)[0] ||
        sortByStartDesc(claims)[0];

      const coachQid = chosen?.mainsnak?.datavalue?.value?.id;
      if (!coachQid) return null;

      const startRaw: string | undefined =
        chosen?.qualifiers?.P580?.[0]?.datavalue?.value?.time;
      const appointedYear = startRaw?.match(/\+?(\d{4})/)?.[1];

      // Fetch coach entity labels, DOB (P569), citizenship (P27), and enwiki sitelink
      const coachWdRes = await fetch(
        `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${coachQid}&props=labels|claims|sitelinks&languages=zh-hk|zh-hant|ja|en&format=json&origin=*`
      );
      if (!coachWdRes.ok) return null;
      const coachWd = await coachWdRes.json();
      const ent = coachWd.entities?.[coachQid];
      if (!ent) return null;

      const enName = ent.labels?.en?.value || ent.sitelinks?.enwiki?.title || '';
      if (!enName) return null;

      const hkName =
        ent.labels?.['zh-hk']?.value || ent.labels?.['zh-hant']?.value || undefined;
      const jaName = ent.labels?.ja?.value || undefined;
      const dobRaw = ent.claims?.P569?.[0]?.mainsnak?.datavalue?.value?.time;
      const age = calcAge(dobRaw);
      const natQid = ent.claims?.P27?.[0]?.mainsnak?.datavalue?.value?.id;
      const enWikiTitle = ent.sitelinks?.enwiki?.title || enName;

      // Parallel fetch: coach portrait via Wikipedia pageimages + nationality label via Wikidata
      const [imgRes, natRes] = await Promise.allSettled([
        fetch(
          `https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=240&redirects=1&format=json&origin=*&titles=${encodeURIComponent(enWikiTitle)}`
        ).then((r) => (r.ok ? r.json() : null)),
        natQid
          ? fetch(
              `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${natQid}&props=labels&languages=en&format=json&origin=*`
            ).then((r) => (r.ok ? r.json() : null))
          : Promise.resolve(null),
      ]);

      let photo: string | undefined;
      if (imgRes.status === 'fulfilled' && imgRes.value?.query?.pages) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const page = Object.values(imgRes.value.query.pages)[0] as any;
        photo = page?.thumbnail?.source || undefined;
      }

      let nationality: string | undefined;
      if (natRes.status === 'fulfilled' && natQid) {
        nationality = natRes.value?.entities?.[natQid]?.labels?.en?.value || undefined;
      }

      const info: CoachInfo = {
        name: enName,
        hkName,
        jaName,
        photo,
        age,
        nationality,
        appointedYear,
        checkedAt: Date.now(),
      };
      const cache = loadCache();
      cache[key] = info;
      saveCache();
      return info;
    } catch {
      return null;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, task);
  return task;
}
