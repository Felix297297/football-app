import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Newspaper,
  RefreshCw,
  Search,
  Settings,
  Trophy,
  Users,
} from 'lucide-react';
import { MatchCard } from './components/MatchCard';
import { MatchDetailModal } from './components/MatchDetailModal';
import { NewsView } from './components/NewsView';
import { RulesView } from './components/RulesView';
import { SettingsModal } from './components/SettingsModal';
import { StandingsView } from './components/StandingsView';
import { TeamsView } from './components/TeamsView';
import { LEAGUES } from './data/leagues';
import { translateTeamName } from './i18n/teamNames';
import { t } from './i18n/translations';
import {
  fetchLeagueMatchesLive,
  fetchLeagueNewsLive,
  fetchLeagueStandingsLive,
  fetchLeagueTeamsLive,
  loadApiSettings,
  loadStaticSnapshots,
  saveApiSettings,
} from './services/footballApi';
import type {
  ApiSettings,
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

export default function App() {
  const [lang, setLang] = useState<Lang>(loadSavedLang);
  const [activeTab, setActiveTab] = useState<NavTab>('matches');
  const [selectedLeague, setSelectedLeague] = useState<string>('eng.1');
  const [matchFilter, setMatchFilter] = useState<'all' | 'live' | 'upcoming' | 'finished'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [matchDetails, setMatchDetails] = useState<Record<string, MatchDetail>>({});
  const [standings, setStandings] = useState<Record<string, StandingGroup[]>>({});
  const [teams, setTeams] = useState<Record<string, TeamInfo[]>>({});
  const [news, setNews] = useState<NewsArticle[]>([]);

  const [selectedMatch, setSelectedMatch] = useState<MatchItem | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [settings, setSettings] = useState<ApiSettings>(loadApiSettings);
  const [showSettings, setShowSettings] = useState(false);

  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [dataMode, setDataMode] = useState<'snapshot' | 'live'>('snapshot');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleLangChange = (next: Lang) => {
    setLang(next);
    localStorage.setItem(LANG_KEY, next);
    document.documentElement.lang = next;
  };

  // Load static GitHub Actions snapshot on first paint
  useEffect(() => {
    loadStaticSnapshots().then((snap) => {
      if (snap.matches.length) setMatches(snap.matches);
      if (Object.keys(snap.details).length) setMatchDetails(snap.details);
      if (Object.keys(snap.standings).length) setStandings(snap.standings);
      if (Object.keys(snap.teams).length) setTeams(snap.teams);
      if (snap.news.length) setNews(snap.news);
      if (snap.updatedAt) setLastUpdated(snap.updatedAt);
    });
  }, []);

  // Live refresh function for active league(s)
  const refreshLive = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const targetLeagues =
        selectedLeague === 'all'
          ? ['eng.1', 'esp.1', 'ger.1', 'ita.1', 'fra.1', 'uefa.champions']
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
        setDataMode('live');
        setLastUpdated(new Date().toISOString());
      }

      if (selectedLeague !== 'all' && standingResults[0]?.status === 'fulfilled') {
        setStandings((prev) => ({ ...prev, [selectedLeague]: standingResults[0].status === 'fulfilled' ? standingResults[0].value : [] }));
      }

      if (selectedLeague !== 'all' && teamResults[0]?.status === 'fulfilled') {
        setTeams((prev) => ({ ...prev, [selectedLeague]: teamResults[0].status === 'fulfilled' ? teamResults[0].value : [] }));
      }

      const freshNews: NewsArticle[] = [];
      for (const nr of newsResults) {
        if (nr.status === 'fulfilled') freshNews.push(...nr.value);
      }
      if (freshNews.length > 0) {
        setNews((prev) => {
          const seen = new Set<string>();
          const merged = [...freshNews, ...prev].filter((item) => {
            const key = (item.url || item.title).toLowerCase();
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
      // Keep snapshot data on network error
    } finally {
      setIsRefreshing(false);
    }
  }, [selectedLeague]);

  // Trigger live refresh when league changes + periodic auto-refresh
  useEffect(() => {
    refreshLive();
    if (!settings.autoRefreshSeconds) return;
    const timer = setInterval(refreshLive, settings.autoRefreshSeconds * 1000);
    return () => clearInterval(timer);
  }, [refreshLive, settings.autoRefreshSeconds]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (selectedLeague !== 'all' && m.leagueCode !== selectedLeague) return false;
      if (matchFilter === 'live' && m.status.state !== 'in') return false;
      if (matchFilter === 'upcoming' && m.status.state !== 'pre') return false;
      if (matchFilter === 'finished' && m.status.state !== 'post') return false;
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
  }, [matches, selectedLeague, matchFilter, searchQuery, lang]);

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return news.filter((a) => {
      if (selectedLeague !== 'all' && a.leagueCode !== 'global' && a.leagueCode !== selectedLeague) {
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

            <button
              className="icon-btn"
              onClick={() => setShowSettings(true)}
              aria-label={t(lang, 'settingsTitle')}
            >
              <Settings size={15} />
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
        {/* Live status strip */}
        <div className="status-strip">
          <div className="status-pill">
            <span className="dot-live" />
            <span>
              {dataMode === 'live' ? t(lang, 'dataSourceLive') : t(lang, 'dataSourceSnapshot')}
              {settings.autoRefreshSeconds > 0
                ? ` · ${t(lang, 'autoRefreshOn')} ${settings.autoRefreshSeconds}s`
                : ''}
            </span>
          </div>
          {lastUpdated && (
            <span>
              {t(lang, 'lastUpdated')}:{' '}
              {new Date(lastUpdated).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
          )}
        </div>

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
              {(['all', 'live', 'upcoming', 'finished'] as const).map((f) => (
                <button
                  key={f}
                  className={`filter-chip ${matchFilter === f ? 'active' : ''}`}
                  onClick={() => setMatchFilter(f)}
                >
                  {t(
                    lang,
                    f === 'all'
                      ? 'filterAll'
                      : f === 'live'
                        ? 'filterLive'
                        : f === 'upcoming'
                          ? 'filterUpcoming'
                          : 'filterFinished'
                  )}
                </button>
              ))}
            </div>

            {filteredMatches.length > 0 ? (
              <div className="match-grid">
                {filteredMatches.map((match) => (
                  <MatchCard
                    key={match.id}
                    match={match}
                    lang={lang}
                    onSelect={setSelectedMatch}
                  />
                ))}
              </div>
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
          lang={lang}
          onClose={() => setSelectedMatch(null)}
          onDetailLoaded={(id, detail) =>
            setMatchDetails((prev) => ({ ...prev, [id]: detail }))
          }
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          lang={lang}
          onSave={(next) => {
            setSettings(next);
            saveApiSettings(next);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
