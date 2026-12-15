import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import { FavoriteTeamsModal } from './components/FavoriteTeamsModal';
import { LeadersView } from './components/LeadersView';
import { MatchCard } from './components/MatchCard';
import { MatchDetailModal } from './components/MatchDetailModal';
import { NewsView } from './components/NewsView';
import { PlayerStatsModal } from './components/PlayerStatsModal';
import { RulesView } from './components/RulesView';
import { StandingsView } from './components/StandingsView';
import { TeamsView } from './components/TeamsView';
import { LEAGUES } from './data/leagues';
import { translateTeamName } from './i18n/teamNames';
import { t } from './i18n/translations';
import {
  fetchLeagueLeadersLive,
  fetchLeagueNewsLive,
  fetchLeagueScoreboardByDate,
  fetchLeagueScoreboardQuick,
  fetchLeagueStandingsLive,
  loadStaticSnapshots,
} from './services/footballApi';
import type {
  FavoriteTeam,
  Lang,
  LeagueLeaders,
  MatchDetail,
  MatchItem,
  NavTab,
  NewsArticle,
  SelectedPlayerSeed,
  StandingGroup,
  TeamInfo,
} from './types/football';

const LANG_KEY = 'pitchpulse_lang_v1';
const FAV_TEAMS_KEY = 'pitchpulse_fav_teams_v1';
const LEAGUE_KEY = 'pitchpulse_league_v1';
const TAB_KEY = 'pitchpulse_tab_v1';

function loadSavedLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved === 'zh-HK' || saved === 'en' || saved === 'ja') return saved;
  return 'zh-HK';
}

function loadSavedLeague(): string {
  const saved = localStorage.getItem(LEAGUE_KEY);
  if (saved && (saved === 'all' || saved === 'favorites' || LEAGUES.some((l) => l.code === saved))) {
    return saved;
  }
  return 'all';
}

function loadSavedTab(): NavTab {
  const saved = localStorage.getItem(TAB_KEY);
  if (
    saved === 'matches' ||
    saved === 'standings' ||
    saved === 'leaders' ||
    saved === 'teams' ||
    saved === 'news' ||
    saved === 'rules'
  ) {
    return saved;
  }
  return 'matches';
}

function loadSavedFavorites(): FavoriteTeam[] {
  try {
    const raw = localStorage.getItem(FAV_TEAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'unknown';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateGroupHeader(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((targetStart - todayStart) / 86400_000);

  const locale = lang === 'zh-HK' ? 'zh-HK' : lang === 'ja' ? 'ja-JP' : 'en-GB';
  const sameYear = d.getFullYear() === now.getFullYear();
  const formatted = new Intl.DateTimeFormat(locale, {
    ...(sameYear ? {} : { year: 'numeric' }),
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  }).format(d);

  if (diffDays === 0) {
    const prefix = lang === 'zh-HK' ? '今日' : lang === 'ja' ? '今日' : 'Today';
    return `${prefix} · ${formatted}`;
  }
  if (diffDays === 1) {
    const prefix = lang === 'zh-HK' ? '明日' : lang === 'ja' ? '明日' : 'Tomorrow';
    return `${prefix} · ${formatted}`;
  }
  if (diffDays === -1) {
    const prefix = lang === 'zh-HK' ? '昨日' : lang === 'ja' ? '昨日' : 'Yesterday';
    return `${prefix} · ${formatted}`;
  }
  return formatted;
}

export default function App() {
  const [lang, setLang] = useState<Lang>(loadSavedLang);
  const [activeTab, setActiveTabState] = useState<NavTab>(loadSavedTab);
  const [selectedLeague, setSelectedLeagueState] = useState<string>(loadSavedLeague);
  const [matchFilter, setMatchFilter] = useState<'live' | 'upcoming' | 'finished'>('upcoming');
  const [searchQuery, setSearchQuery] = useState('');

  const setActiveTab = useCallback((next: NavTab) => {
    setActiveTabState(next);
    try {
      localStorage.setItem(TAB_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const setSelectedLeague = useCallback((next: string) => {
    setSelectedLeagueState(next);
    try {
      localStorage.setItem(LEAGUE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const [matches, setMatches] = useState<MatchItem[]>([]);
  const matchesRef = useRef<MatchItem[]>(matches);
  matchesRef.current = matches;
  const [matchDetails, setMatchDetails] = useState<Record<string, MatchDetail>>({});
  const [standings, setStandings] = useState<Record<string, StandingGroup[]>>({});
  const [teams, setTeams] = useState<Record<string, TeamInfo[]>>({});
  const [leaders, setLeaders] = useState<Record<string, LeagueLeaders>>({});
  const [news, setNews] = useState<NewsArticle[]>([]);

  const [favorites, setFavorites] = useState<FavoriteTeam[]>(loadSavedFavorites);
  const favoritesRef = useRef<FavoriteTeam[]>(favorites);
  favoritesRef.current = favorites;
  const [showFavModal, setShowFavModal] = useState(false);

  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<SelectedPlayerSeed | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);
  const favoriteNameKeys = useMemo(
    () => new Set(favorites.map((f) => f.name.trim().toLowerCase())),
    [favorites]
  );

  const handleToggleFavorite = useCallback((team: FavoriteTeam) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === team.id);
      const next = exists ? prev.filter((f) => f.id !== team.id) : [...prev, team];
      try {
        localStorage.setItem(FAV_TEAMS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleLangChange = (next: Lang) => {
    setLang(next);
    localStorage.setItem(LANG_KEY, next);
    document.documentElement.lang = next;
  };

  // Load static GitHub Actions snapshot on first paint, then trigger overdue self-heal if needed
  useEffect(() => {
    loadStaticSnapshots().then((snap) => {
      if (snap.matches.length) {
        setMatches((prev) => {
          const map = new Map(snap.matches.map((m) => [m.id, m]));
          for (const liveMatch of prev) map.set(liveMatch.id, liveMatch);
          const merged = Array.from(map.values()).sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
          );
          matchesRef.current = merged;
          return merged;
        });
        // Immediately reconcile any overdue matches loaded from snapshot
        const nowMs = Date.now();
        const stalePairs = new Map<string, { code: string; ymd: string }>();
        for (const m of snap.matches) {
          if (m.status.state !== 'pre' && m.status.state !== 'in') continue;
          const mMs = new Date(m.date).getTime();
          if (Number.isNaN(mMs) || mMs > nowMs || nowMs - mMs > 5 * 86400_000) continue;
          const d = new Date(mMs);
          const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
          const key = `${m.leagueCode}:${ymd}`;
          if (!stalePairs.has(key)) stalePairs.set(key, { code: m.leagueCode, ymd });
        }
        const pairs = Array.from(stalePairs.values()).slice(0, 12);
        if (pairs.length > 0) {
          Promise.allSettled(
            pairs.map(({ code, ymd }) => fetchLeagueScoreboardByDate(code, ymd))
          ).then((results) => {
            const healed: MatchItem[] = [];
            for (const r of results) {
              if (r.status === 'fulfilled') healed.push(...r.value);
            }
            if (healed.length > 0) {
              setMatches((prev) => {
                const map = new Map(prev.map((m) => [m.id, m]));
                for (const hm of healed) map.set(hm.id, hm);
                return Array.from(map.values()).sort(
                  (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
                );
              });
            }
          });
        }
      }
      if (Object.keys(snap.details).length) {
        setMatchDetails((prev) => ({ ...snap.details, ...prev }));
      }
      if (Object.keys(snap.standings).length) {
        setStandings((prev) => ({ ...snap.standings, ...prev }));
      }
      if (Object.keys(snap.teams).length) {
        setTeams((prev) => ({ ...snap.teams, ...prev }));
      }
      if (Object.keys(snap.leaders).length) {
        setLeaders((prev) => ({ ...snap.leaders, ...prev }));
      }
      if (snap.news.length) {
        setNews((prev) => {
          const seen = new Set<string>();
          return [...prev, ...snap.news].filter((item) => {
            const key = `${item.leagueCode}:${(item.url || item.title).toLowerCase()}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        });
      }
    });
  }, []);

  // Fast, lightweight real-time refresh (1 quick scoreboard request per league so mobile updates in ~200ms)
  const refreshLive = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const currentFavs = favoritesRef.current;
      const favLeagues = Array.from(
        new Set([
          ...currentFavs.map((f) => f.leagueCode),
          'uefa.champions',
          'uefa.europa',
        ])
      );

      const targetLeagues =
        selectedLeague === 'all'
          ? ['eng.1', 'esp.1', 'ger.1', 'ita.1', 'fra.1', 'uefa.champions', 'uefa.europa']
          : selectedLeague === 'favorites'
            ? favLeagues.length > 0
              ? favLeagues
              : ['eng.1']
            : [selectedLeague];

      const isSingleLeague = selectedLeague !== 'all' && selectedLeague !== 'favorites';

      // Self-heal overdue 'pre' or 'in' matches from yesterday / earlier today whose date already passed
      const nowMs = Date.now();
      const overduePairs = new Map<string, { code: string; ymd: string }>();
      for (const m of matchesRef.current) {
        if (m.status.state !== 'pre' && m.status.state !== 'in') continue;
        const mMs = new Date(m.date).getTime();
        if (Number.isNaN(mMs) || mMs > nowMs) continue;
        // Only check matches within the past 5 days
        if (nowMs - mMs > 5 * 86400_000) continue;
        if (isSingleLeague && m.leagueCode !== selectedLeague) continue;
        const d = new Date(mMs);
        const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
        const key = `${m.leagueCode}:${ymd}`;
        if (!overduePairs.has(key)) {
          overduePairs.set(key, { code: m.leagueCode, ymd });
        }
      }
      const overdueChecks = Array.from(overduePairs.values()).slice(0, 10);

      const [matchResults, overdueResults, standingResults, leadersResults, newsResults] =
        await Promise.all([
          Promise.allSettled(targetLeagues.map((code) => fetchLeagueScoreboardQuick(code))),
          Promise.allSettled(
            overdueChecks.map(({ code, ymd }) => fetchLeagueScoreboardByDate(code, ymd))
          ),
          isSingleLeague
            ? Promise.allSettled([fetchLeagueStandingsLive(selectedLeague)])
            : Promise.resolve([]),
          isSingleLeague
            ? Promise.allSettled([fetchLeagueLeadersLive(selectedLeague)])
            : Promise.resolve([]),
          Promise.allSettled(targetLeagues.slice(0, 4).map((code) => fetchLeagueNewsLive(code))),
        ]);

      const fetchedMatches: MatchItem[] = [];
      for (const r of [...matchResults, ...overdueResults]) {
        if (r.status === 'fulfilled') fetchedMatches.push(...r.value);
      }
      if (fetchedMatches.length > 0) {
        setMatches((prev) => {
          const map = new Map(prev.map((m) => [m.id, m]));
          for (const m of fetchedMatches) map.set(m.id, m);
          return Array.from(map.values()).sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
          );
        });
      }

      if (isSingleLeague && standingResults[0]?.status === 'fulfilled') {
        setStandings((prev) => ({
          ...prev,
          [selectedLeague]:
            standingResults[0].status === 'fulfilled' ? standingResults[0].value : [],
        }));
      }

      if (isSingleLeague && leadersResults[0]?.status === 'fulfilled') {
        const freshLeaders = leadersResults[0].value;
        if (freshLeaders.goals.length || freshLeaders.assists.length) {
          setLeaders((prev) => ({
            ...prev,
            [selectedLeague]: {
              ...freshLeaders,
              goalkeepers: prev[selectedLeague]?.goalkeepers,
            },
          }));
        }
      }

      const freshNews: NewsArticle[] = [];
      for (const nr of newsResults) {
        if (nr.status === 'fulfilled') freshNews.push(...nr.value);
      }
      if (freshNews.length > 0) {
        setNews((prev) => {
          const seen = new Set<string>();
          const merged = [...freshNews, ...prev].filter((item) => {
            const key = `${item.leagueCode}:${(item.url || item.title).toLowerCase()}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          return merged.sort(
            (a, b) => new Date(b.published).getTime() - new Date(a.published).getTime()
          );
        });
      }
    } catch {
      // Keep current data on transient network errors
    } finally {
      setIsRefreshing(false);
    }
  }, [selectedLeague]);

  const hasLiveMatches = useMemo(
    () => matches.some((m) => m.status.state === 'in'),
    [matches]
  );

  // Ultra-responsive automatic polling: 15s during live games, 30s otherwise
  useEffect(() => {
    refreshLive();
    const pollMs = hasLiveMatches ? 15_000 : 30_000;
    const timer = setInterval(refreshLive, pollMs);
    return () => clearInterval(timer);
  }, [refreshLive, hasLiveMatches]);

  // Build league-scoped W-D-L record lookup (e.g. "eng.1:382" -> "8-3-3") so Euro/World Cup/UCL never collide
  const teamRecords = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [leagueCode, groups] of Object.entries(standings)) {
      for (const g of groups || []) {
        for (const row of g.rows || []) {
          if (row.teamId) {
            map[`${leagueCode}:${row.teamId}`] = `${row.won}-${row.drawn}-${row.lost}`;
          }
        }
      }
    }
    return map;
  }, [standings]);

  // League / Favorites scoped matches
  const leagueMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (selectedLeague === 'favorites') {
        const isFavMatch =
          favoriteIds.has(m.home.id) ||
          favoriteIds.has(m.away.id) ||
          favoriteNameKeys.has(m.home.name.trim().toLowerCase()) ||
          favoriteNameKeys.has(m.away.name.trim().toLowerCase());
        if (!isFavMatch) return false;
      } else if (selectedLeague !== 'all' && m.leagueCode !== selectedLeague) {
        return false;
      }

      if (q) {
        const hay = [
          m.home.name,
          m.away.name,
          translateTeamName(m.home.name, lang),
          translateTeamName(m.away.name, lang),
          m.venue,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, selectedLeague, searchQuery, lang, favoriteIds, favoriteNameKeys]);

  const matchCounts = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let finished = 0;
    for (const m of leagueMatches) {
      if (m.status.state === 'in') live++;
      else if (m.status.state === 'post' || m.status.completed) finished++;
      else upcoming++;
    }
    return { live, upcoming, finished };
  }, [leagueMatches]);

  // Auto-switch matchFilter when switching to a league so users don't land on an empty tab
  useEffect(() => {
    if (!leagueMatches.length) return;
    if (matchFilter === 'live' && matchCounts.live === 0) {
      setMatchFilter(matchCounts.upcoming > 0 ? 'upcoming' : 'finished');
    } else if (matchFilter === 'upcoming' && matchCounts.upcoming === 0) {
      setMatchFilter(matchCounts.live > 0 ? 'live' : 'finished');
    } else if (matchFilter === 'finished' && matchCounts.finished === 0) {
      setMatchFilter(matchCounts.live > 0 ? 'live' : 'upcoming');
    }
  }, [selectedLeague, leagueMatches.length]);

  const filteredMatches = useMemo(() => {
    const subset = leagueMatches.filter((m) => {
      if (matchFilter === 'live') return m.status.state === 'in';
      if (matchFilter === 'finished') return m.status.state === 'post' || m.status.completed;
      return m.status.state === 'pre' && !m.status.completed;
    });

    if (matchFilter === 'finished') {
      return [...subset].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
    return [...subset].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [leagueMatches, matchFilter]);

  // Group ALL views by Date (All Leagues, Favorites, and Individual Leagues!)
  const groupedByDate = useMemo(() => {
    const map = new Map<string, { label: string; items: MatchItem[] }>();
    for (const m of filteredMatches) {
      const key = getLocalDateKey(m.date);
      const existing = map.get(key);
      if (existing) {
        existing.items.push(m);
      } else {
        map.set(key, { label: formatDateGroupHeader(m.date, lang), items: [m] });
      }
    }
    return Array.from(map.entries());
  }, [filteredMatches, lang]);

  const selectedMatch = useMemo(
    () => (selectedMatchId ? matches.find((m) => m.id === selectedMatchId) || null : null),
    [matches, selectedMatchId]
  );

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return news.filter((a) => {
      if (selectedLeague === 'favorites') {
        if (!favorites.length) return false;
        const text = `${a.title} ${a.summary}`.toLowerCase();
        const mentionsFav = favorites.some((f) => {
          const en = f.name.toLowerCase();
          const shortEn = en.replace(/\s+(fc|cf|united|city|hotspur)$/i, '').trim();
          return text.includes(en) || (shortEn.length >= 4 && text.includes(shortEn));
        });
        const inFavLeague = favorites.some((f) => f.leagueCode === a.leagueCode);
        if (!mentionsFav && !inFavLeague) return false;
      } else if (selectedLeague !== 'all' && a.leagueCode !== selectedLeague) {
        return false;
      }

      if (q && !`${a.title} ${a.summary} ${a.source}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [news, selectedLeague, searchQuery, favorites]);

  const effectiveLeagueForTable =
    selectedLeague === 'all' || selectedLeague === 'favorites' ? 'eng.1' : selectedLeague;

  const favoriteLeagueCodes = useMemo(
    () => Array.from(new Set(favorites.map((f) => f.leagueCode))),
    [favorites]
  );

  const favoriteTeamsAsInfo = useMemo(
    () =>
      favorites.map((f) => ({
        id: f.id,
        name: f.name,
        shortName: f.name,
        abbreviation: '',
        logo: f.logo,
        color: '#10b981',
        venue: '',
        leagueCodeOverride: f.leagueCode,
      })),
    [favorites]
  );

  const navItems: Array<{ id: NavTab; label: string; icon: typeof CalendarDays }> = [
    { id: 'matches', label: t(lang, 'navMatches'), icon: CalendarDays },
    { id: 'standings', label: t(lang, 'navStandings'), icon: Trophy },
    { id: 'leaders', label: t(lang, 'navLeaders'), icon: Award },
    { id: 'teams', label: t(lang, 'navTeams'), icon: Users },
    { id: 'news', label: t(lang, 'navNews'), icon: Newspaper },
    { id: 'rules', label: t(lang, 'navRules'), icon: BookOpen },
  ];

  const handleJumpToTeam = (leagueCode: string, teamId: string) => {
    setSelectedLeague(leagueCode);
    setSelectedTeamId(teamId);
    setActiveTab('teams');
  };

  const showLeagueTagOnCards = selectedLeague === 'all' || selectedLeague === 'favorites';

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-icon">⚽</div>
            <div>
              <div className="brand-title">{t(lang, 'appName')}</div>
              <div className="brand-sub">{t(lang, 'appSubtitle')}</div>
            </div>
          </div>

          <div className="header-controls">
            <div className="lang-switcher" role="group" aria-label="Language">
              <button
                className={`lang-btn ${lang === 'zh-HK' ? 'active' : ''}`}
                onClick={() => handleLangChange('zh-HK')}
              >
                繁中(港)
              </button>
              <button
                className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => handleLangChange('en')}
              >
                EN
              </button>
              <button
                className={`lang-btn ${lang === 'ja' ? 'active' : ''}`}
                onClick={() => handleLangChange('ja')}
              >
                日本語
              </button>
            </div>

            <button className="icon-btn" onClick={refreshLive} disabled={isRefreshing}>
              <RefreshCw size={14} className={isRefreshing ? 'spin' : ''} />
              <span>{isRefreshing ? t(lang, 'refreshing') : t(lang, 'refreshNow')}</span>
            </button>
          </div>
        </div>

        <nav className="desktop-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-pill ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="main-content">
        {/* Search & League selector */}
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="search"
              className="search-input"
              placeholder={t(lang, 'searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="league-scroll">
            <button
              className={`league-chip ${selectedLeague === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedLeague('all')}
            >
              🌐 {t(lang, 'allLeagues')}
            </button>

            <button
              className={`league-chip ${selectedLeague === 'favorites' ? 'active' : ''}`}
              style={
                selectedLeague === 'favorites'
                  ? {
                      borderColor: '#facc15',
                      background: 'rgba(250, 204, 21, 0.16)',
                      color: '#fde047',
                    }
                  : undefined
              }
              onClick={() => setSelectedLeague('favorites')}
            >
              <Star
                size={14}
                color="#facc15"
                fill={favorites.length > 0 ? '#facc15' : 'none'}
              />
              <span>
                {t(lang, 'favTeams')}
                {favorites.length > 0 ? ` (${favorites.length})` : ''}
              </span>
            </button>

            {LEAGUES.map((league) => (
              <button
                key={league.code}
                className={`league-chip ${selectedLeague === league.code ? 'active' : ''}`}
                onClick={() => setSelectedLeague(league.code)}
              >
                <span>{league.countryCode}</span>
                <span>{league.shortName[lang]}</span>
              </button>
            ))}
          </div>

          {/* Favorite teams quick ribbon when Favorites is selected */}
          {selectedLeague === 'favorites' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
                padding: '10px 12px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 14,
              }}
            >
              {favorites.map((fav) => {
                const name = translateTeamName(fav.name, lang);
                return (
                  <span
                    key={fav.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: 'rgba(250, 204, 21, 0.12)',
                      border: '1px solid rgba(250, 204, 21, 0.35)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                    }}
                  >
                    {fav.logo && (
                      <img src={fav.logo} alt={name} width={16} height={16} style={{ objectFit: 'contain' }} />
                    )}
                    {name}
                  </span>
                );
              })}

              <button
                type="button"
                className="icon-btn"
                style={{ borderColor: '#facc15', color: '#fde047' }}
                onClick={() => setShowFavModal(true)}
              >
                <Plus size={14} />
                <span>{t(lang, 'manageFavs')}</span>
              </button>
            </div>
          )}
        </div>

        {/* Empty prompt if Favorites selected with 0 teams */}
        {selectedLeague === 'favorites' && favorites.length === 0 ? (
          <div className="empty-state">
            <Star size={30} color="#facc15" fill="#facc15" style={{ marginBottom: 10 }} />
            <div style={{ maxWidth: 460, margin: '0 auto 14px', lineHeight: 1.6 }}>
              {t(lang, 'addFavPrompt')}
            </div>
            <button
              type="button"
              className="nav-pill active"
              style={{ background: '#facc15', color: '#090d16' }}
              onClick={() => setShowFavModal(true)}
            >
              <Plus size={16} />
              {t(lang, 'pickFavTitle')}
            </button>
          </div>
        ) : (
          <>
            {/* Tab views */}
            {activeTab === 'matches' && (
              <section>
                <div className="filter-row">
                  {(['live', 'upcoming', 'finished'] as const).map((f) => {
                    const count = matchCounts[f];
                    const labelKey =
                      f === 'live'
                        ? 'filterLive'
                        : f === 'upcoming'
                          ? 'filterUpcoming'
                          : 'filterFinished';
                    return (
                      <button
                        key={f}
                        className={`filter-chip ${matchFilter === f ? 'active' : ''}`}
                        onClick={() => setMatchFilter(f)}
                      >
                        {f === 'live' && count > 0 && (
                          <span
                            className="dot-red"
                            style={{
                              display: 'inline-block',
                              marginRight: 6,
                              verticalAlign: 'middle',
                            }}
                          />
                        )}
                        {t(lang, labelKey)} ({count})
                      </button>
                    );
                  })}
                </div>

                {groupedByDate.length > 0 ? (
                  groupedByDate.map(([dateKey, group]) => (
                    <div key={dateKey} className="league-group-block">
                      <div className="date-group-header">
                        <CalendarDays size={15} color="#10b981" />
                        <span>{group.label}</span>
                        <span className="date-group-count">{group.items.length}</span>
                      </div>
                      <div className="match-grid">
                        {group.items.map((match) => (
                          <MatchCard
                            key={match.id}
                            match={match}
                            lang={lang}
                            showLeagueTag={showLeagueTagOnCards}
                            homeRecord={teamRecords[`${match.leagueCode}:${match.home.id}`]}
                            awayRecord={teamRecords[`${match.leagueCode}:${match.away.id}`]}
                            onSelect={(m) => setSelectedMatchId(m.id)}
                          />
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">{t(lang, 'noMatches')}</div>
                )}
              </section>
            )}

            {activeTab === 'standings' &&
              (selectedLeague === 'favorites' ? (
                <div>
                  {favoriteLeagueCodes.map((code) => (
                    <StandingsView
                      key={code}
                      leagueCode={code}
                      groups={standings[code] || []}
                      lang={lang}
                      favoriteIds={favoriteIds}
                      onToggleFavorite={handleToggleFavorite}
                      onSelectTeam={handleJumpToTeam}
                    />
                  ))}
                </div>
              ) : (
                <StandingsView
                  leagueCode={effectiveLeagueForTable}
                  groups={standings[effectiveLeagueForTable] || []}
                  lang={lang}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  onSelectTeam={handleJumpToTeam}
                />
              ))}

            {activeTab === 'leaders' && (
              <LeadersView
                selectedLeague={selectedLeague}
                leadersByLeague={leaders}
                favorites={favorites}
                searchQuery={searchQuery}
                lang={lang}
                onSelectPlayer={setSelectedPlayer}
              />
            )}

            {activeTab === 'teams' && (
              <TeamsView
                leagueCode={effectiveLeagueForTable}
                teams={
                  selectedLeague === 'favorites'
                    ? favoriteTeamsAsInfo
                    : teams[effectiveLeagueForTable] || []
                }
                selectedTeamId={selectedTeamId}
                lang={lang}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                onSelectTeamId={setSelectedTeamId}
                onSelectPlayer={setSelectedPlayer}
              />
            )}

            {activeTab === 'news' && <NewsView articles={filteredNews} lang={lang} />}

            {activeTab === 'rules' && (
              <RulesView
                selectedLeague={selectedLeague === 'favorites' ? 'all' : selectedLeague}
                lang={lang}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="mobile-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`mobile-nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {selectedMatch && (
        <MatchDetailModal
          match={selectedMatch}
          cachedDetail={matchDetails[selectedMatch.id]}
          homeRecord={teamRecords[`${selectedMatch.leagueCode}:${selectedMatch.home.id}`]}
          awayRecord={teamRecords[`${selectedMatch.leagueCode}:${selectedMatch.away.id}`]}
          favoriteIds={favoriteIds}
          onToggleFavorite={handleToggleFavorite}
          onSelectPlayer={setSelectedPlayer}
          lang={lang}
          onClose={() => setSelectedMatchId(null)}
          onDetailLoaded={(id, detail) =>
            setMatchDetails((prev) => ({ ...prev, [id]: detail }))
          }
        />
      )}

      {selectedPlayer && (
        <PlayerStatsModal
          seed={selectedPlayer}
          lang={lang}
          onClose={() => setSelectedPlayer(null)}
        />
      )}

      {showFavModal && (
        <FavoriteTeamsModal
          teamsByLeague={teams}
          favorites={favorites}
          lang={lang}
          onToggleFavorite={handleToggleFavorite}
          onClose={() => setShowFavModal(false)}
        />
      )}
    </div>
  );
}
