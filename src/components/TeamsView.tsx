import { useEffect, useMemo, useState } from 'react';
import { Briefcase, Loader2, Star, Users } from 'lucide-react';
import { translateCoachName } from '../i18n/coachNames';
import { getKnownPlayerPosition, translatePlayerName } from '../i18n/playerNames';
import { translateTeamName } from '../i18n/teamNames';
import {
  normalizePositionCode,
  t,
  translateNationality,
  translatePosition,
} from '../i18n/translations';
import { fetchTeamCoachLive, getCachedCoach, type CoachInfo } from '../services/coachService';
import { fetchTeamRosterLive } from '../services/footballApi';
import {
  batchEnrichPlayers,
  getCachedPlayerMeta,
  subscribePlayerMeta,
} from '../services/playerEnrichment';
import type {
  FavoriteTeam,
  Lang,
  SelectedPlayerSeed,
  SquadPlayer,
  TeamInfo,
} from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface TeamsViewProps {
  leagueCode: string;
  teams: Array<TeamInfo & { leagueCodeOverride?: string }>;
  selectedTeamId: string | null;
  lang: Lang;
  favoriteIds?: Set<string>;
  onToggleFavorite?: (team: FavoriteTeam) => void;
  onSelectTeamId: (teamId: string) => void;
  onSelectPlayer: (player: SelectedPlayerSeed) => void;
}

type SquadGroupKey = 'GK' | 'CB' | 'FB' | 'CDM' | 'CM' | 'CAM' | 'Winger' | 'FW';

function positionGroup(pos: string): SquadGroupKey {
  const code = normalizePositionCode(pos);
  if (code === 'GK') return 'GK';
  if (code === 'LB' || code === 'RB' || code === 'LWB' || code === 'RWB') return 'FB';
  if (code === 'CB' || code === 'DF') return 'CB';
  if (code === 'CDM') return 'CDM';
  if (code === 'CAM') return 'CAM';
  if (code === 'LW' || code === 'RW') return 'Winger';
  if (code === 'ST' || code === 'SS' || code === 'FW') return 'FW';
  return 'CM';
}

export function TeamsView({
  leagueCode,
  teams,
  selectedTeamId,
  lang,
  favoriteIds,
  onToggleFavorite,
  onSelectTeamId,
  onSelectPlayer,
}: TeamsViewProps) {
  const [rosterCache, setRosterCache] = useState<Record<string, SquadPlayer[]>>({});
  const [coach, setCoach] = useState<CoachInfo | null>(null);
  const [metaVersion, setMetaVersion] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return subscribePlayerMeta(() => setMetaVersion((v) => v + 1));
  }, []);

  const activeTeam = useMemo(() => {
    if (!teams.length) return null;
    return teams.find((tm) => tm.id === selectedTeamId) || teams[0];
  }, [teams, selectedTeamId]);

  const activeTeamId = activeTeam?.id || '';
  const activeTeamName = activeTeam?.name || '';
  const effectiveTeamLeague = activeTeam?.leagueCodeOverride || leagueCode;
  const cacheKey = activeTeamId ? `${effectiveTeamLeague}:${activeTeamId}` : '';
  const squad = cacheKey ? rosterCache[cacheKey] : undefined;

  // Fetch current head coach from Wikidata P286
  useEffect(() => {
    if (!activeTeamName) {
      setCoach(null);
      return;
    }
    const cached = getCachedCoach(activeTeamName, effectiveTeamLeague);
    setCoach(cached || null);
    if (cached !== undefined) return;

    let mounted = true;
    fetchTeamCoachLive(activeTeamName, effectiveTeamLeague)
      .then((info) => {
        if (mounted) setCoach(info);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [activeTeamName, effectiveTeamLeague]);

  useEffect(() => {
    if (!activeTeamId || !cacheKey) return;
    if (rosterCache[cacheKey] && rosterCache[cacheKey].length > 0) {
      batchEnrichPlayers(
        rosterCache[cacheKey].map((p) => p.name),
        activeTeamName
      );
      return;
    }

    let mounted = true;
    setLoading(true);
    fetchTeamRosterLive(effectiveTeamLeague, activeTeamId)
      .then((players) => {
        if (!mounted) return;
        if (players.length > 0) {
          setRosterCache((prev) => ({ ...prev, [cacheKey]: players }));
          batchEnrichPlayers(
            players.map((p) => p.name),
            activeTeamName
          );
        }
      })
      .catch(() => {
        // Do not poison cache on transient mobile network error
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [activeTeamId, activeTeamName, cacheKey, effectiveTeamLeague]);

  const grouped = useMemo(() => {
    const groups: Record<SquadGroupKey, Array<SquadPlayer & { effectivePos: string }>> = {
      GK: [],
      CB: [],
      FB: [],
      CDM: [],
      CM: [],
      CAM: [],
      Winger: [],
      FW: [],
    };
    for (const p of squad || []) {
      const known = getKnownPlayerPosition(p.name);
      const cachedPos = getCachedPlayerMeta(p.name)?.position;
      const rawPos = known || cachedPos || p.position;
      // Never leave generic "D" / "F" label if placed in CB / ST
      const effectivePos =
        rawPos === 'D' || rawPos === 'DF'
          ? 'CB'
          : rawPos === 'F' || rawPos === 'FW'
            ? 'ST'
            : rawPos === 'M' || rawPos === 'MF'
              ? 'CM'
              : rawPos;
      groups[positionGroup(effectivePos)].push({ ...p, effectivePos });
    }
    return groups;
  }, [squad, metaVersion]);

  if (!teams.length) {
    return <div className="empty-state">{t(lang, 'noSquad')}</div>;
  }

  const groupOrder: SquadGroupKey[] = ['GK', 'CB', 'FB', 'CDM', 'CM', 'CAM', 'Winger', 'FW'];

  return (
    <div className="teams-layout">
      <aside className="panel" style={{ marginBottom: 0 }}>
        <div className="panel-header">
          <span className="panel-title">
            {t(lang, 'team')} ({teams.length})
          </span>
        </div>
        <div className="team-list-grid">
          {teams.map((tm) => {
            const name = translateTeamName(tm.name, lang);
            const isActive = activeTeam?.id === tm.id;
            return (
              <button
                key={tm.id}
                className={`team-select-card ${isActive ? 'active' : ''}`}
                onClick={() => onSelectTeamId(tm.id)}
              >
                {tm.logo ? (
                  <img src={tm.logo} alt={name} className="team-logo" loading="lazy" />
                ) : (
                  <span className="team-logo-placeholder">{name.slice(0, 2)}</span>
                )}
                <span
                  style={{
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {name}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="panel" style={{ marginBottom: 0 }}>
        {activeTeam && (
          <div className="panel-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {activeTeam.logo && (
                <img
                  src={activeTeam.logo}
                  alt={activeTeam.name}
                  width={38}
                  height={38}
                  style={{ objectFit: 'contain' }}
                />
              )}
              <div>
                <h2 className="panel-title">{translateTeamName(activeTeam.name, lang)}</h2>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  {activeTeam.venue ? `${t(lang, 'venue')}: ${activeTeam.venue}` : t(lang, 'squadTitle')}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {onToggleFavorite && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() =>
                    onToggleFavorite({
                      id: activeTeam.id,
                      name: activeTeam.name,
                      logo: activeTeam.logo,
                      leagueCode: effectiveTeamLeague,
                    })
                  }
                >
                  <Star
                    size={15}
                    color={favoriteIds?.has(activeTeam.id) ? '#facc15' : 'var(--text-secondary)'}
                    fill={favoriteIds?.has(activeTeam.id) ? '#facc15' : 'none'}
                  />
                </button>
              )}
              <Users size={18} color="#10b981" />
            </div>
          </div>
        )}

        <div style={{ padding: 16 }}>
          {coach && (
            <div className="squad-group">
              <div className="squad-group-title" style={{ color: '#facc15' }}>
                {t(lang, 'headCoach')}
              </div>
              <div className="coach-card">
                {coach.photo ? (
                  <img
                    src={coach.photo}
                    alt={coach.name}
                    className="coach-avatar-img"
                    loading="lazy"
                  />
                ) : (
                  <div className="coach-avatar-fallback">
                    <Briefcase size={20} color="#facc15" />
                  </div>
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.98rem', color: '#ffffff' }}>
                      {translateCoachName(coach.name, lang, coach.hkName, coach.jaName)}
                    </strong>
                    <span className="coach-role-badge">{t(lang, 'coachLabel')}</span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                    {[
                      coach.age != null
                        ? lang === 'zh-HK'
                          ? `${coach.age} 歲`
                          : lang === 'ja'
                            ? `${coach.age}歳`
                            : `Age ${coach.age}`
                        : null,
                      translateNationality(coach.nationality, lang) || null,
                      coach.appointedYear
                        ? `${t(lang, 'appointedSince')} ${coach.appointedYear}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="empty-state">
              <Loader2 size={24} className="spin" style={{ marginBottom: 8 }} />
              <div>{t(lang, 'loadingSquad')}</div>
            </div>
          ) : squad && squad.length > 0 ? (
            groupOrder.map((bucket) =>
              grouped[bucket].length > 0 ? (
                <div key={bucket} className="squad-group">
                  <div className="squad-group-title">
                    {t(lang, `group${bucket}`)} ({grouped[bucket].length})
                  </div>
                  <div className="player-grid">
                    {grouped[bucket].map((p) => {
                      const displayName = translatePlayerName(p.name, lang);
                      const natLabel = translateNationality(p.nationality, lang);
                      return (
                        <button
                          type="button"
                          key={p.id || p.name}
                          className="player-card clickable"
                          onClick={() =>
                            onSelectPlayer({
                              id: p.id,
                              name: p.name,
                              jersey: p.jersey,
                              position: p.effectivePos,
                              headshot: p.headshot,
                              teamName: activeTeam?.name,
                              teamLogo: activeTeam?.logo,
                              age: p.age,
                              nationality: p.nationality,
                            })
                          }
                        >
                          <PlayerAvatar
                            id={p.id}
                            englishName={p.name}
                            displayName={displayName}
                            headshot={p.headshot}
                            jersey={p.jersey}
                            size={44}
                            accentColor="#34d399"
                          />
                          <div style={{ minWidth: 0, textAlign: 'left' }}>
                            <div
                              style={{
                                fontWeight: 700,
                                fontSize: '0.9rem',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {displayName}
                            </div>
                            <div
                              style={{
                                fontSize: '0.74rem',
                                color: 'var(--text-secondary)',
                                marginTop: 2,
                              }}
                            >
                              <span style={{ color: '#6ee7b7', fontWeight: 600 }}>
                                {translatePosition(p.effectivePos, lang)}
                              </span>
                              {p.age ? ` · ${p.age}` : ''}
                              {natLabel ? ` · ${natLabel}` : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null
            )
          ) : (
            <div className="empty-state">{t(lang, 'noSquad')}</div>
          )}
        </div>
      </section>
    </div>
  );
}
