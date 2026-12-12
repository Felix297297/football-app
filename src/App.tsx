import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Newspaper,
  RefreshCw,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import { MatchCard } from './components/MatchCard';
import { MatchDetailModal } from './components/MatchDetailModal';
import { NewsView } from './components/NewsView';
import { RulesView } from './components/RulesView';
import { StandingsView } from './components/StandingsView';
import { TeamsView } from './components/TeamsView';
import { getLeagueByCode, LEAGUES } from './data/leagues';
import { translateTeamName } from './i18n/teamNames';
import { t } from './i18n/translations';
import {
  fetchLeagueMatchesLive,
  fetchLeagueNewsLive,
  fetchLeagueStandingsLive,
  fetchLeagueTeamsLive,
  loadStaticSnapshots,
} from './services/footballApi';
import type {
  Lang,
  MatchDetail,
  MatchItem,
  NavTab,
  NewsArticle,
  StandingGroup,
  TeamInfo,
} from './types/football';

const LANG_KEY = 'pitchpulse_lang_v1';

function loadSavedLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved === 'zh-HK' || saved === 'en' || saved === 'ja') return saved;
  return 'zh-HK';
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
  const formatted = new Intl.DateTimeFormat(locale, {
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
  const [activeTab, setActiveTab] = useState<NavTab>('matches');
  const [selectedLeague, setSelectedLeague] = useState<string>('eng.1');
  const [matchFilter, setMatchFilter] = useState<'live' | 'upcoming' | 'finished'>('upcoming');
  const [searchQuery, setSearchQuery] = useState('');

  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [matchDetails, setMatchDetails] = useState<Record<string, MatchDetail>>({});
  const [standings, setStandings] = useState<Record<string, StandingGroup[]>>({});
  const [teams, setTeams] = useState<Record<string, TeamInfo[]>>({});
  const [news, setNews] = useState<NewsArticle[]>([]);

  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleLangChange = (next: Lang) => {
    setLang(next);
    localStorage.setItem(LANG_KEY, next);
    document.documentElement.lang = next;
  };

  // Load static GitHub Actions snapshot on first paint for instant load
  useEffect(() => {
    loadStaticSnapshots().then((snap) => {
      if (snap.matches.length) setMatches(snap.matches);
      if (Object.keys(snap.details).length) setMatchDetails(snap.details);
      if (Object.keys(snap.standings).length) setStandings(snap.standings);
      if (Object.keys(snap.teams).length) setTeams(snap.teams);
      if (snap.news.length) setNews(snap.news);
    });
  }, []);

  // Direct real-time refresh function
  const refreshLive = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const targetLeagues =
        selectedLeague === 'all'
          ? ['eng.1', 'esp.1', 'ger.1', 'ita.1', 'fra.1', 'uefa.champions', 'uefa.europa']
          : [selectedLeague];

      const [matchResults, standingResults, teamResults, newsResults] = await Promise.all([
        Promise.allSettled(targetLeagues.map((code) => fetchLeagueMatchesLive(code))),
        selectedLeague !== 'all'
          ? Promise.allSettled([fetchLeagueStandingsLive(selectedLeague)])
          : Promise.resolve([]),
        selectedLeague !== 'all'
          ? Promise.allSettled([fetchLeagueTeamsLive(selectedLeague)])
          : Promise.resolve([]),
        Promise.allSettled(targetLeagues.slice(0, 3).map((code) => fetchLeagueNewsLive(code))),
      ]);

      const fetchedMatches: MatchItem[] = [];
      for (const r of matchResults) {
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

      if (selectedLeague !== 'all' && standingResults[0]?.status === 'fulfilled') {
        setStandings((prev) => ({
          ...prev,
          [selectedLeague]: standingResults[0].status === 'fulfilled' ? standingResults[0].value : [],
        }));
      }

      if (selectedLeague !== 'all' && teamResults[0]?.status === 'fulfilled') {
        setTeams((prev) => ({
          ...prev,
          [selectedLeague]: teamResults[0].status === 'fulfilled' ? teamResults[0].value : [],
        }));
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

  // Build W-D-L record lookup (e.g. "7-4-3") from standings for Apple Sports cards
  const teamRecords = useMemo(() => {
    const map: Record<string, string> = {};
    for (const groups of Object.values(standings)) {
      for (const g of groups || []) {
        for (const row of g.rows || []) {
          if (row.teamId && !map[row.teamId]) {
            map[row.teamId] = `${row.won}-${row.drawn}-${row.lost}`;
          }
        }
      }
    }
    return map;
  }, [standings]);

  // League-scoped match counts per status
  const leagueMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (selectedLeague !== 'all' && m.leagueCode !== selectedLeague) return false;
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
  }, [matches, selectedLeague, searchQuery, lang]);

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

    // Finished matches: newest first; Upcoming/Live matches: chronological
    if (matchFilter === 'finished') {
      return [...subset].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
    return [...subset].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [leagueMatches, matchFilter]);

  const groupedByDate = useMemo(() => {
    if (selectedLeague !== 'all') return null;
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
  }, [filteredMatches, selectedLeague, lang]);

  const selectedMatch = useMemo(
    () => (selectedMatchId ? matches.find((m) => m.id === selectedMatchId) || null : null),
    [matches, selectedMatchId]
  );

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return news.filter((a) => {
      if (selectedLeague !== 'all' && a.leagueCode !== selectedLeague) {
        return false;
      }
      if (q && !`${a.title} ${a.summary} ${a.source}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [news, selectedLeague, searchQuery]);

  const effectiveLeagueForTable = selectedLeague === 'all' ? 'eng.1' : selectedLeague;

  const navItems: Array<{ id: NavTab; label: string; icon: typeof CalendarDays }> = [
    { id: 'matches', label: t(lang, 'navMatches'), icon: CalendarDays },
    { id: 'standings', label: t(lang, 'navStandings'), icon: Trophy },
    { id: 'teams', label: t(lang, 'navTeams'), icon: Users },
    { id: 'news', label: t(lang, 'navNews'), icon: Newspaper },
    { id: 'rules', label: t(lang, 'navRules'), icon: BookOpen },
  ];

  const handleJumpToTeam = (leagueCode: string, teamId: string) => {
    setSelectedLeague(leagueCode);
    setSelectedTeamId(teamId);
    setActiveTab('teams');
  };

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
        </div>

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
                        style={{ display: 'inline-block', marginRight: 6, verticalAlign: 'middle' }}
                      />
                    )}
                    {t(lang, labelKey)} ({count})
                  </button>
                );
              })}
            </div>

            {filteredMatches.length > 0 ? (
              groupedByDate ? (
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
                          showLeagueTag
                          homeRecord={teamRecords[match.home.id]}
                          awayRecord={teamRecords[match.away.id]}
                          onSelect={(m) => setSelectedMatchId(m.id)}
                        />
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="match-grid">
                  {filteredMatches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      lang={lang}
                      homeRecord={teamRecords[match.home.id]}
                      awayRecord={teamRecords[match.away.id]}
                      onSelect={(m) => setSelectedMatchId(m.id)}
                    />
                  ))}
                </div>
              )
            ) : (
              <div className="empty-state">{t(lang, 'noMatches')}</div>
            )}
          </section>
        )}

        {activeTab === 'standings' && (
          <StandingsView
            leagueCode={effectiveLeagueForTable}
            groups={standings[effectiveLeagueForTable] || []}
            lang={lang}
            onSelectTeam={handleJumpToTeam}
          />
        )}

        {activeTab === 'teams' && (
          <TeamsView
            leagueCode={effectiveLeagueForTable}
            teams={teams[effectiveLeagueForTable] || []}
            selectedTeamId={selectedTeamId}
            lang={lang}
            onSelectTeamId={setSelectedTeamId}
          />
        )}

        {activeTab === 'news' && <NewsView articles={filteredNews} lang={lang} />}

        {activeTab === 'rules' && <RulesView selectedLeague={selectedLeague} lang={lang} />}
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
          homeRecord={teamRecords[selectedMatch.home.id]}
          awayRecord={teamRecords[selectedMatch.away.id]}
          lang={lang}
          onClose={() => setSelectedMatchId(null)}
          onDetailLoaded={(id, detail) =>
            setMatchDetails((prev) => ({ ...prev, [id]: detail }))
          }
        />
      )}
    </div>
  );
}
