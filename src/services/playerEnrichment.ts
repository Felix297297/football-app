export interface PlayerEnrichedMeta {
  photo?: string;
  position?: string;
  hkName?: string;
  jaName?: string;
  checkedAt: number;
}

const CACHE_KEY = 'pitchpulse_player_meta_v4';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days for hits
const MISS_TTL_MS = 1000 * 60 * 5; // 5 minutes for misses

let memoryCache: Record<string, PlayerEnrichedMeta> | null = null;
const listeners = new Set<() => void>();
const posLabelCache: Record<string, string> = {};

export function normalizePlayerKey(name: string): string {
  return (name || '')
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
function notifyAndSave() {
  for (const fn of listeners) fn();
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const cache = loadCache();
      const entries = Object.entries(cache);
      if (entries.length > 2000) {
        entries.sort((a, b) => b[1].checkedAt - a[1].checkedAt);
        memoryCache = Object.fromEntries(entries.slice(0, 1600));
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(memoryCache));
    } catch {
      // Ignore quota errors
    }
  }, 400);
}

export function subscribePlayerMeta(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCachedPlayerMeta(name: string): PlayerEnrichedMeta | undefined {
  const cache = loadCache();
  const entry = cache[normalizePlayerKey(name)];
  if (!entry) return undefined;
  const ttl = entry.photo || entry.position ? CACHE_TTL_MS : MISS_TTL_MS;
  if (Date.now() - entry.checkedAt > ttl) return undefined;
  return entry;
}

function mergePlayerMeta(name: string, patch: Partial<PlayerEnrichedMeta>) {
  const key = normalizePlayerKey(name);
  if (!key) return;
  const cache = loadCache();
  const prev = cache[key];
  cache[key] = {
    photo: patch.photo || prev?.photo,
    position: patch.position || prev?.position,
    hkName: patch.hkName || prev?.hkName,
    jaName: patch.jaName || prev?.jaName,
    checkedAt: Date.now(),
  };
}

// Convert an array of Wikidata P413 position labels or bio text into an exact tactical code,
// prioritizing specific roles (especially Winger / CAM / CDM / CB / LB / RB) over generic Forward/Midfielder/Defender!
export function pickBestTacticalPosition(labels: string[]): string | undefined {
  const joined = labels.map((l) => l.toLowerCase()).join(' | ');
  if (!joined) return undefined;

  if (joined.includes('goalkeeper')) return 'GK';

  // Wingers MUST take priority over generic "forward" so wingers never land in Strikers!
  if (joined.includes('left wing-back') || joined.includes('left wingback')) return 'LWB';
  if (joined.includes('right wing-back') || joined.includes('right wingback')) return 'RWB';
  if (joined.includes('left winger') || joined.includes('left wing') || joined.includes('outside left')) return 'LW';
  if (joined.includes('right winger') || joined.includes('right wing') || joined.includes('outside right')) return 'RW';
  if (joined.includes('winger') || joined.includes('wing half') || joined.includes('wide midfielder')) return 'LW';

  // Specific midfield roles
  if (joined.includes('attacking midfielder') || joined.includes('playmaker')) return 'CAM';
  if (joined.includes('defensive midfielder') || joined.includes('holding midfielder')) return 'CDM';
  if (joined.includes('left midfielder')) return 'LM';
  if (joined.includes('right midfielder')) return 'RM';
  if (joined.includes('central midfielder')) return 'CM';

  // Specific defensive roles
  if (joined.includes('left-back') || joined.includes('left back') || joined.includes('left full-back')) return 'LB';
  if (joined.includes('right-back') || joined.includes('right back') || joined.includes('right full-back')) return 'RB';
  if (joined.includes('wing-back') || joined.includes('wingback')) return 'RWB';
  if (joined.includes('full-back') || joined.includes('fullback')) return 'RB';
  if (joined.includes('centre-back') || joined.includes('center-back') || joined.includes('central defender') || joined.includes('stopper') || joined.includes('sweeper')) {
    return 'CB';
  }

  // Specific striker roles
  if (joined.includes('second striker') || joined.includes('deep-lying forward') || joined.includes('inside forward')) return 'SS';
  if (joined.includes('centre-forward') || joined.includes('center-forward') || joined.includes('striker')) return 'ST';

  // Generic fallbacks
  if (joined.includes('midfielder')) return 'CM';
  if (joined.includes('defender')) return 'CB';
  if (joined.includes('forward')) return 'ST';

  return undefined;
}

export function extractPositionFromBioSentence(extract: string): string | undefined {
  if (!extract) return undefined;
  const firstSentence = extract.split(/\.\s+/)[0] || extract;
  return pickBestTacticalPosition([firstSentence]);
}

const inflightBatches = new Set<string>();

export async function batchEnrichPlayers(
  names: string[],
  teamName?: string
): Promise<void> {
  const uniqueNames = Array.from(new Set(names.filter(Boolean)));
  const missing = uniqueNames.filter((n) => {
    const c = getCachedPlayerMeta(n);
    return !c || (!c.photo && !c.position);
  });

  if (!missing.length) return;

  const batchSig = missing.map(normalizePlayerKey).sort().join(',');
  if (inflightBatches.has(batchSig)) return;
  inflightBatches.add(batchSig);

  try {
    // 1. Optional TheSportsDB 2-request team cutout prefetch (gives transparent cutouts where available)
    if (teamName) {
      prefetchTeamPlayersFromTsdb(teamName).catch(() => {});
    }

    // 2. Batch Wikipedia pageimages + Wikidata Q-IDs (up to 45 titles per single HTTP request!)
    const chunks: string[][] = [];
    for (let i = 0; i < missing.length; i += 45) {
      chunks.push(missing.slice(i, i + 45));
    }

    const unresolvedForSearch: string[] = [];

    for (const chunk of chunks) {
      const wUrl =
        'https://en.wikipedia.org/w/api.php?action=query&prop=pageimages|pageprops|description&piprop=thumbnail&pithumbsize=240&pilimit=50&redirects=1&format=json&origin=*&titles=' +
        encodeURIComponent(chunk.join('|'));

      const wRes = await fetch(wUrl);
      if (!wRes.ok) continue;
      const wData = await wRes.json();

      // Build reverse title map (input name -> final resolved Wikipedia page title)
      const normMap = new Map<string, string>();
      for (const n of wData.query?.normalized || []) {
        normMap.set(n.from, n.to);
      }
      const redirMap = new Map<string, string>();
      for (const r of wData.query?.redirects || []) {
        redirMap.set(r.from, r.to);
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pagesByTitle = new Map<string, any>();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const page of Object.values(wData.query?.pages || {}) as any[]) {
        if (page?.title && !page.missing) {
          pagesByTitle.set(page.title, page);
        }
      }

      const qidToOriginalNames = new Map<string, string[]>();

      for (const origName of chunk) {
        const step1 = normMap.get(origName) || origName;
        const finalTitle = redirMap.get(step1) || step1;
        const page = pagesByTitle.get(finalTitle);

        const desc = String(page?.description || '').toLowerCase();
        const isDisambig =
          desc.includes('topics referred to') ||
          desc.includes('disambiguation') ||
          page?.pageprops?.disambiguation != null;
        const isNonFootballPerson =
          page &&
          desc &&
          !desc.includes('football') &&
          !desc.includes('soccer') &&
          !desc.includes('goalkeeper') &&
          !isDisambig;

        if (!page || isDisambig || isNonFootballPerson) {
          unresolvedForSearch.push(origName);
          continue;
        }

        const photo = page.thumbnail?.source || undefined;
        const posFromDesc = extractPositionFromBioSentence(desc);
        mergePlayerMeta(origName, { photo, position: posFromDesc });

        const qid = page.pageprops?.wikibase_item;
        if (qid) {
          const list = qidToOriginalNames.get(qid) || [];
          list.push(origName);
          qidToOriginalNames.set(qid, list);
        }
      }

      // 3. Single batch Wikidata request for P413 positions + zh-hk / ja player names!
      const qids = Array.from(qidToOriginalNames.keys());
      if (qids.length > 0) {
        const wdUrl =
          'https://www.wikidata.org/w/api.php?action=wbgetentities&ids=' +
          qids.join('|') +
          '&props=claims|labels&languages=zh-hk|zh-hant|ja|en&format=json&origin=*';
        const wdRes = await fetch(wdUrl);
        if (wdRes.ok) {
          const wdData = await wdRes.json();
          const unknownPosQids = new Set<string>();

          for (const qid of qids) {
            const claims = wdData.entities?.[qid]?.claims?.P413 || [];
            for (const c of claims) {
              const pid = c.mainsnak?.datavalue?.value?.id;
              if (pid && !posLabelCache[pid]) unknownPosQids.add(pid);
            }
          }

          if (unknownPosQids.size > 0) {
            const posUrl =
              'https://www.wikidata.org/w/api.php?action=wbgetentities&ids=' +
              Array.from(unknownPosQids).join('|') +
              '&props=labels&languages=en&format=json&origin=*';
            const posRes = await fetch(posUrl);
            if (posRes.ok) {
              const posData = await posRes.json();
              for (const pid of unknownPosQids) {
                const lbl = posData.entities?.[pid]?.labels?.en?.value;
                if (lbl) posLabelCache[pid] = lbl;
              }
            }
          }

          for (const [qid, origNames] of qidToOriginalNames.entries()) {
            const ent = wdData.entities?.[qid];
            if (!ent) continue;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const p413Labels = (ent.claims?.P413 || [])
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .map((c: any) => posLabelCache[c.mainsnak?.datavalue?.value?.id])
              .filter(Boolean) as string[];
            const bestPos = pickBestTacticalPosition(p413Labels);
            // Strictly use Traditional Chinese (zh-hk / zh-hant) so Simplified characters never leak
            const hkName =
              ent.labels?.['zh-hk']?.value || ent.labels?.['zh-hant']?.value || undefined;
            const jaName = ent.labels?.ja?.value || undefined;

            for (const origName of origNames) {
              mergePlayerMeta(origName, {
                position: bestPos,
                hkName,
                jaName,
              });
            }
          }
        }
      }
    }

    notifyAndSave();

    // 4. Lightweight fallback for academy/disambiguated names (e.g. "Joan Martínez", "Jesús Fortea")
    for (const name of unresolvedForSearch.slice(0, 12)) {
      await enrichSingleFallback(name, teamName);
    }
    if (unresolvedForSearch.length > 0) {
      notifyAndSave();
    }

    // 5. Fill remaining missing photos & refine generic positions via TheSportsDB cutout search
    const stillMissingPhoto = uniqueNames.filter((n) => !getCachedPlayerMeta(n)?.photo);
    if (stillMissingPhoto.length > 0) {
      let tsdbUpdated = false;
      for (const name of stillMissingPhoto.slice(0, 14)) {
        const hit = await fetchSingleFromTheSportsDb(name);
        if (hit) tsdbUpdated = true;
      }
      if (tsdbUpdated) notifyAndSave();
    }
  } catch {
    // Ignore transient network errors
  } finally {
    inflightBatches.delete(batchSig);
  }
}

async function fetchSingleFromTheSportsDb(name: string): Promise<boolean> {
  try {
    const query = encodeURIComponent(name.trim().replace(/\s+/g, '_'));
    const res = await fetch(
      `https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p=${query}`
    );
    if (!res.ok) return false;
    const data = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const players: any[] = data?.player || [];
    if (!players.length) return false;

    const normTarget = normalizePlayerKey(name);
    const match =
      players.find(
        (p) =>
          String(p.strSport || '').toLowerCase() === 'soccer' &&
          normalizePlayerKey(p.strPlayer || '') === normTarget
      ) ||
      players.find((p) => String(p.strSport || '').toLowerCase() === 'soccer');

    if (!match) return false;
    const photo = match.strCutout || match.strThumb || match.strRender || undefined;
    const bestPos = match.strPosition ? pickBestTacticalPosition([match.strPosition]) : undefined;
    if (!photo && !bestPos) return false;

    const prev = getCachedPlayerMeta(name);
    const shouldUpgradePos =
      bestPos && (!prev?.position || ['CB', 'CM', 'ST', 'DF', 'MF', 'FW'].includes(prev.position));

    mergePlayerMeta(name, {
      photo: photo || prev?.photo,
      position: shouldUpgradePos ? bestPos : prev?.position,
    });
    return true;
  } catch {
    return false;
  }
}

async function enrichSingleFallback(name: string, teamName?: string): Promise<void> {
  try {
    // Try Wikipedia REST summary with _(footballer) suffix or search
    const candidates = [`${name} (footballer)`, name];
    for (const cand of candidates) {
      const slug = encodeURIComponent(cand.trim().replace(/\s+/g, '_'));
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`);
      if (!res.ok) continue;
      const data = await res.json();
      if (data?.type === 'disambiguation') continue;
      const text = `${data?.description || ''} ${data?.extract || ''}`;
      if (!/football|soccer|goalkeeper|midfielder|defender|winger|striker|forward/i.test(text)) {
        continue;
      }
      const pos = extractPositionFromBioSentence(data?.extract || data?.description || '');
      const photo = data?.thumbnail?.source || undefined;
      if (pos || photo) {
        mergePlayerMeta(name, { photo, position: pos });
        return;
      }
    }

    // Try MediaWiki search with teamName + footballer
    const q = encodeURIComponent(`${name} ${teamName || ''} footballer`.trim());
    const sRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&srlimit=1&format=json&origin=*`
    );
    if (sRes.ok) {
      const sData = await sRes.json();
      const title = sData.query?.search?.[0]?.title;
      if (title) {
        const sumRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`
        );
        if (sumRes.ok) {
          const sum = await sumRes.json();
          const extract = `${sum?.description || ''} ${sum?.extract || ''}`;
          // Verify last name matches so we don't match an unrelated player
          const lastWord = normalizePlayerKey(name).split(/\s+/).pop() || '';
          if (lastWord && normalizePlayerKey(sum?.title || '').includes(lastWord)) {
            mergePlayerMeta(name, {
              photo: sum?.thumbnail?.source || undefined,
              position: extractPositionFromBioSentence(extract),
            });
            return;
          }
        }
      }
    }

    mergePlayerMeta(name, {});
  } catch {
    mergePlayerMeta(name, {});
  }
}

const teamPrefetched = new Set<string>();
export async function prefetchTeamPlayersFromTsdb(teamName: string): Promise<void> {
  const teamKey = normalizePlayerKey(teamName);
  if (!teamKey || teamPrefetched.has(teamKey)) return;
  teamPrefetched.add(teamKey);

  try {
    const tQuery = encodeURIComponent(teamName.trim().replace(/\s+/g, '_'));
    const teamRes = await fetch(
      `https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=${tQuery}`
    );
    if (!teamRes.ok) return;
    const teamData = await teamRes.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const teams: any[] = teamData?.teams || [];
    const soccerTeam =
      teams.find((tm) => String(tm.strSport || '').toLowerCase() === 'soccer') || teams[0];
    if (!soccerTeam?.idTeam) return;

    const rosterRes = await fetch(
      `https://www.thesportsdb.com/api/v1/json/123/lookup_all_players.php?id=${soccerTeam.idTeam}`
    );
    if (!rosterRes.ok) return;
    const rosterData = await rosterRes.json();
    let updated = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const p of (rosterData?.player || []) as any[]) {
      if (!p.strPlayer) continue;
      const bestPos = p.strPosition ? pickBestTacticalPosition([p.strPosition]) : undefined;
      mergePlayerMeta(p.strPlayer, {
        photo: p.strCutout || p.strThumb || undefined,
        position: bestPos || p.strPosition || undefined,
      });
      updated = true;
    }
    if (updated) notifyAndSave();
  } catch {
    // Ignore errors
  }
}

export async function enrichPlayer(name: string): Promise<PlayerEnrichedMeta> {
  const cached = getCachedPlayerMeta(name);
  if (cached && (cached.photo || cached.position)) return cached;
  await batchEnrichPlayers([name]);
  return getCachedPlayerMeta(name) || { checkedAt: Date.now() };
}
