import { useEffect, useMemo, useState } from 'react';
import { Award, ChevronRight } from 'lucide-react';
import { getLeagueByCode } from '../data/leagues';
import { translatePlayerName } from '../i18n/playerNames';
import { translateTeamName } from '../i18n/teamNames';
import { t } from '../i18n/translations';
import { batchEnrichPlayers, subscribePlayerMeta } from '../services/playerEnrichment';
import type {
  FavoriteTeam,
  GoalkeeperLeaderEntry,
  Lang,
  LeaderEntry,
  LeagueLeaders,
  SelectedPlayerSeed,
} from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface LeadersViewProps {
  selectedLeague: string;
  leadersByLeague: Record<string, LeagueLeaders>;
  favorites: FavoriteTeam[];
  searchQuery: string;
  lang: Lang;
  onSelectPlayer: (player: SelectedPlayerSeed) => void;
}

type LeaderBoardTab =
  | 'goals'
  | 'assists'
  | 'ga'
  | 'efficiency'
  | 'saves'
  | 'goalsPrevented'
  | 'cleanSheets'
  | 'savePct';

const TOP5_CODES = ['eng.1', 'esp.1', 'ger.1', 'ita.1', 'fra.1'];

function isGkTab(tab: LeaderBoardTab): boolean {
  return (
    tab === 'saves' ||
    tab === 'goalsPrevented' ||
    tab === 'cleanSheets' ||
    tab === 'savePct'
  );
}

function mergeCombinedEntries(entries: LeaderEntry[]): LeaderEntry[] {
  const map = new Map<string, LeaderEntry>();
  for (const e of entries) {
    const key = `${e.leagueCode}:${e.playerId}`;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, { ...e });
    } else {
      prev.matches = Math.max(prev.matches, e.matches);
      prev.goals = Math.max(prev.goals, e.goals);
      prev.assists = Math.max(prev.assists, e.assists);
      if (!prev.teamLogo && e.teamLogo) prev.teamLogo = e.teamLogo;
    }
  }
  return Array.from(map.values());
}

export function LeadersView({
  selectedLeague,
  leadersByLeague,
  favorites,
  searchQuery,
  lang,
  onSelectPlayer,
}: LeadersViewProps) {
  const [boardTab, setBoardTab] = useState<LeaderBoardTab>('goals');
  const [, setMetaTick] = useState(0);

  useEffect(() => subscribePlayerMeta(() => setMetaTick((v) => v + 1)), []);

  const favIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);
  const favNames = useMemo(
    () => new Set(favorites.map((f) => f.name.trim().toLowerCase())),
    [favorites]
  );

  const sourceCodes = useMemo(
    () =>
      selectedLeague === 'all'
        ? TOP5_CODES
        : selectedLeague === 'favorites'
          ? Object.keys(leadersByLeague)
          : [selectedLeague],
    [selectedLeague, leadersByLeague]
  );

  const rankedOutfield = useMemo(() => {
    if (isGkTab(boardTab)) return [];

    const rawGoals: LeaderEntry[] = [];
    const rawAssists: LeaderEntry[] = [];

    for (const code of sourceCodes) {
      const ld = leadersByLeague[code];
      if (!ld) continue;
      rawGoals.push(...(ld.goals || []));
      rawAssists.push(...(ld.assists || []));
    }

    let list: LeaderEntry[] = [];
    if (boardTab === 'goals') {
      list = mergeCombinedEntries(rawGoals)
        .filter((e) => e.goals > 0)
        .sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.matches - b.matches);
    } else if (boardTab === 'assists') {
      list = mergeCombinedEntries(rawAssists)
        .filter((e) => e.assists > 0)
        .sort((a, b) => b.assists - a.assists || b.goals - a.goals || a.matches - b.matches);
    } else if (boardTab === 'ga') {
      list = mergeCombinedEntries([...rawGoals, ...rawAssists])
        .filter((e) => e.goals + e.assists > 0)
        .sort(
          (a, b) =>
            b.goals + b.assists - (a.goals + a.assists) ||
            b.goals - a.goals ||
            a.matches - b.matches
        );
    } else {
      list = mergeCombinedEntries(rawGoals)
        .filter((e) => e.goals > 0 && e.matches >= 3)
        .sort(
          (a, b) =>
            b.goals / Math.max(1, b.matches) - a.goals / Math.max(1, a.matches) ||
            b.goals - a.goals
        );
    }

    if (selectedLeague === 'favorites') {
      list = list.filter(
        (e) => favIds.has(e.teamId) || favNames.has(e.teamName.trim().toLowerCase())
      );
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((e) => {
        const hay = [
          e.playerName,
          translatePlayerName(e.playerName, lang),
          e.teamName,
          translateTeamName(e.teamName, lang),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    }

    return list.slice(0, 35);
  }, [sourceCodes, selectedLeague, leadersByLeague, boardTab, favIds, favNames, searchQuery, lang]);

  const rankedGoalkeepers = useMemo(() => {
    if (!isGkTab(boardTab)) return [];

    const rawGks: GoalkeeperLeaderEntry[] = [];
    for (const code of sourceCodes) {
      const ld = leadersByLeague[code];
      if (!ld?.goalkeepers?.length) continue;
      rawGks.push(...ld.goalkeepers);
    }

    let list = [...rawGks];
    if (boardTab === 'saves') {
      list = list
        .filter((g) => g.saves > 0)
        .sort((a, b) => b.saves - a.saves || b.savePct - a.savePct);
    } else if (boardTab === 'goalsPrevented') {
      list = list
        .filter((g) => g.matches >= 3 && g.saves + g.goalsConceded >= 5)
        .sort((a, b) => b.goalsPrevented - a.goalsPrevented || b.savePct - a.savePct);
    } else if (boardTab === 'cleanSheets') {
      list = list
        .filter((g) => g.matches > 0)
        .sort(
          (a, b) =>
            b.cleanSheets - a.cleanSheets ||
            a.goalsConceded - b.goalsConceded ||
            b.saves - a.saves
        );
    } else {
      list = list
        .filter((g) => g.matches >= 3 && g.saves + g.goalsConceded >= 8)
        .sort((a, b) => b.savePct - a.savePct || b.saves - a.saves);
    }

    if (selectedLeague === 'favorites') {
      list = list.filter(
        (g) => favIds.has(g.teamId) || favNames.has(g.teamName.trim().toLowerCase())
      );
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((g) => {
        const hay = [
          g.playerName,
          translatePlayerName(g.playerName, lang),
          g.teamName,
          translateTeamName(g.teamName, lang),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    }

    return list.slice(0, 35);
  }, [sourceCodes, selectedLeague, leadersByLeague, boardTab, favIds, favNames, searchQuery, lang]);

  // Batch enrich portraits & HK/JA names for the visible leaderboard players
  useEffect(() => {
    const names = isGkTab(boardTab)
      ? rankedGoalkeepers.map((g) => g.playerName)
      : rankedOutfield.map((e) => e.playerName);
    if (!names.length) return;
    batchEnrichPlayers(names);
  }, [boardTab, rankedOutfield, rankedGoalkeepers]);

  const activeLeague = getLeagueByCode(selectedLeague);
  const showLeagueBadge = selectedLeague === 'all' || selectedLeague === 'favorites';

  const tabs: Array<{ id: LeaderBoardTab; label: string }> = [
    { id: 'goals', label: t(lang, 'leadersScorers') },
    { id: 'assists', label: t(lang, 'leadersAssists') },
    { id: 'ga', label: t(lang, 'leadersGA') },
    { id: 'efficiency', label: t(lang, 'leadersEfficiency') },
    { id: 'saves', label: t(lang, 'leadersSaves') },
    { id: 'goalsPrevented', label: t(lang, 'leadersGoalsPrevented') },
    { id: 'cleanSheets', label: t(lang, 'leadersCleanSheets') },
    { id: 'savePct', label: t(lang, 'leadersSavePct') },
  ];

  const gkMode = isGkTab(boardTab);
  const isEmpty = gkMode ? rankedGoalkeepers.length === 0 : rankedOutfield.length === 0;

  const outfieldPrimaryLabel =
    boardTab === 'goals'
      ? t(lang, 'colGoals')
      : boardTab === 'assists'
        ? t(lang, 'colAssists')
        : boardTab === 'ga'
          ? t(lang, 'colGA')
          : t(lang, 'colPerMatch');

  const gkPrimaryLabel =
    boardTab === 'saves'
      ? t(lang, 'colSaves')
      : boardTab === 'goalsPrevented'
        ? t(lang, 'colGoalsPrevented')
        : boardTab === 'cleanSheets'
          ? t(lang, 'colCleanSheets')
          : t(lang, 'colSavePct');

  return (
    <div>
      <div className="filter-row">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            className={`filter-chip ${boardTab === tb.id ? 'active' : ''}`}
            onClick={() => setBoardTab(tb.id)}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {isEmpty ? (
        <div className="empty-state">
          <Award size={26} style={{ marginBottom: 8 }} />
          <div>{t(lang, 'noLeaders')}</div>
        </div>
      ) : (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              {selectedLeague === 'all'
                ? `🌍 ${t(lang, 'leadersTop5Note')}`
                : activeLeague
                  ? `${activeLeague.countryCode} ${activeLeague.name[lang]}`
                  : t(lang, 'navLeaders')}
            </h2>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {t(lang, 'tapPlayerHint')}
            </span>
          </div>

          <div className="table-wrap">
            {gkMode ? (
              <table className="standings-table leaders-table">
                <thead>
                  <tr>
                    <th style={{ width: 46 }}>{t(lang, 'rank')}</th>
                    <th>{t(lang, 'colPlayer')}</th>
                    <th className="num">{t(lang, 'colMatches')}</th>
                    {boardTab !== 'saves' && <th className="num">{t(lang, 'colSaves')}</th>}
                    {boardTab !== 'cleanSheets' && (
                      <th className="num">{t(lang, 'colCleanSheets')}</th>
                    )}
                    <th className="num">{t(lang, 'colGAAllowed')}</th>
                    <th className="num" style={{ color: '#34d399' }}>
                      {gkPrimaryLabel}
                    </th>
                    <th style={{ width: 26 }} />
                  </tr>
                </thead>
                <tbody>
                  {rankedGoalkeepers.map((gk, idx) => {
                    const rank = idx + 1;
                    const playerDisplay = translatePlayerName(gk.playerName, lang);
                    const teamDisplay = translateTeamName(gk.teamName, lang);
                    const entryLeague = getLeagueByCode(gk.leagueCode);
                    const medal =
                      rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : String(rank);

                    const primaryDisplay =
                      boardTab === 'saves'
                        ? gk.saves
                        : boardTab === 'goalsPrevented'
                          ? `${gk.goalsPrevented > 0 ? '+' : ''}${gk.goalsPrevented.toFixed(1)}`
                          : boardTab === 'cleanSheets'
                            ? gk.cleanSheets
                            : `${gk.savePct.toFixed(1)}%`;

                    const primaryColor =
                      boardTab === 'goalsPrevented' && gk.goalsPrevented < 0
                        ? '#f87171'
                        : '#34d399';

                    return (
                      <tr
                        key={`${gk.leagueCode}-${gk.playerId}-${idx}`}
                        className="leader-row-clickable"
                        onClick={() =>
                          onSelectPlayer({
                            id: gk.playerId,
                            name: gk.playerName,
                            position: 'GK',
                            teamName: gk.teamName,
                            teamLogo: gk.teamLogo,
                          })
                        }
                      >
                        <td
                          style={{ fontWeight: 800, fontSize: rank <= 3 ? '1.05rem' : '0.86rem' }}
                        >
                          {medal}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <PlayerAvatar
                              id={gk.playerId}
                              englishName={gk.playerName}
                              displayName={playerDisplay}
                              size={38}
                              accentColor={rank === 1 ? '#facc15' : '#38bdf8'}
                              hideJerseyBadge
                            />
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontWeight: 700,
                                  fontSize: '0.9rem',
                                  color: '#ffffff',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {playerDisplay}
                              </div>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  fontSize: '0.74rem',
                                  color: 'var(--text-secondary)',
                                  marginTop: 2,
                                }}
                              >
                                {gk.teamLogo && (
                                  <img
                                    src={gk.teamLogo}
                                    alt={teamDisplay}
                                    width={15}
                                    height={15}
                                    style={{ objectFit: 'contain' }}
                                    loading="lazy"
                                  />
                                )}
                                <span>{teamDisplay}</span>
                                {showLeagueBadge && entryLeague && (
                                  <span className="leader-league-tag">
                                    {entryLeague.shortName[lang]}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="num">{gk.matches}</td>
                        {boardTab !== 'saves' && <td className="num">{gk.saves}</td>}
                        {boardTab !== 'cleanSheets' && <td className="num">{gk.cleanSheets}</td>}
                        <td className="num">{gk.goalsConceded}</td>
                        <td className="pts" style={{ color: primaryColor, fontSize: '1.02rem' }}>
                          {primaryDisplay}
                        </td>
                        <td>
                          <ChevronRight size={15} color="var(--text-muted)" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="standings-table leaders-table">
                <thead>
                  <tr>
                    <th style={{ width: 46 }}>{t(lang, 'rank')}</th>
                    <th>{t(lang, 'colPlayer')}</th>
                    <th className="num">{t(lang, 'colMatches')}</th>
                    {boardTab !== 'goals' && <th className="num">{t(lang, 'colGoals')}</th>}
                    {boardTab !== 'assists' && <th className="num">{t(lang, 'colAssists')}</th>}
                    <th className="num" style={{ color: '#34d399' }}>
                      {outfieldPrimaryLabel}
                    </th>
                    <th style={{ width: 26 }} />
                  </tr>
                </thead>
                <tbody>
                  {rankedOutfield.map((entry, idx) => {
                    const rank = idx + 1;
                    const playerDisplay = translatePlayerName(entry.playerName, lang);
                    const teamDisplay = translateTeamName(entry.teamName, lang);
                    const entryLeague = getLeagueByCode(entry.leagueCode);
                    const medal =
                      rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : String(rank);

                    const primaryDisplay =
                      boardTab === 'goals'
                        ? entry.goals
                        : boardTab === 'assists'
                          ? entry.assists
                          : boardTab === 'ga'
                            ? entry.goals + entry.assists
                            : (entry.goals / Math.max(1, entry.matches)).toFixed(2);

                    return (
                      <tr
                        key={`${entry.leagueCode}-${entry.playerId}-${idx}`}
                        className="leader-row-clickable"
                        onClick={() =>
                          onSelectPlayer({
                            id: entry.playerId,
                            name: entry.playerName,
                            teamName: entry.teamName,
                            teamLogo: entry.teamLogo,
                          })
                        }
                      >
                        <td
                          style={{ fontWeight: 800, fontSize: rank <= 3 ? '1.05rem' : '0.86rem' }}
                        >
                          {medal}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <PlayerAvatar
                              id={entry.playerId}
                              englishName={entry.playerName}
                              displayName={playerDisplay}
                              size={38}
                              accentColor={rank === 1 ? '#facc15' : '#34d399'}
                              hideJerseyBadge
                            />
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontWeight: 700,
                                  fontSize: '0.9rem',
                                  color: '#ffffff',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {playerDisplay}
                              </div>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  fontSize: '0.74rem',
                                  color: 'var(--text-secondary)',
                                  marginTop: 2,
                                }}
                              >
                                {entry.teamLogo && (
                                  <img
                                    src={entry.teamLogo}
                                    alt={teamDisplay}
                                    width={15}
                                    height={15}
                                    style={{ objectFit: 'contain' }}
                                    loading="lazy"
                                  />
                                )}
                                <span>{teamDisplay}</span>
                                {showLeagueBadge && entryLeague && (
                                  <span className="leader-league-tag">
                                    {entryLeague.shortName[lang]}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="num">{entry.matches}</td>
                        {boardTab !== 'goals' && <td className="num">{entry.goals}</td>}
                        {boardTab !== 'assists' && <td className="num">{entry.assists}</td>}
                        <td className="pts" style={{ color: '#34d399', fontSize: '1.02rem' }}>
                          {primaryDisplay}
                        </td>
                        <td>
                          <ChevronRight size={15} color="var(--text-muted)" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
