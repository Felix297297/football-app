import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Users } from 'lucide-react';
import { getKnownPlayerPosition, translatePlayerName } from '../i18n/playerNames';
import { translateTeamName } from '../i18n/teamNames';
import {
  normalizePositionCode,
  t,
  translateNationality,
  translatePosition,
} from '../i18n/translations';
import { fetchTeamRosterLive } from '../services/footballApi';
import { getCachedPlayerMeta, prefetchTeamPlayersFromTsdb } from '../services/playerEnrichment';
import type { Lang, SquadPlayer, TeamInfo } from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface TeamsViewProps {
  leagueCode: string;
  teams: TeamInfo[];
  selectedTeamId: string | null;
  lang: Lang;
  onSelectTeamId: (teamId: string) => void;
}

type SquadGroupKey = 'GK' | 'CB' | 'FB' | 'DF' | 'CDM' | 'CM' | 'CAM' | 'Winger' | 'FW';

function positionGroup(pos: string): SquadGroupKey {
  const code = normalizePositionCode(pos);
  if (code === 'GK') return 'GK';
  if (code === 'CB') return 'CB';
  if (code === 'LB' || code === 'RB' || code === 'LWB' || code === 'RWB') return 'FB';
  if (code === 'DF') return 'DF';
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
  onSelectTeamId,
}: TeamsViewProps) {
  const [rosterCache, setRosterCache] = useState<Record<string, SquadPlayer[]>>({});
  const [detailedPositions, setDetailedPositions] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const activeTeam = useMemo(() => {
    if (!teams.length) return null;
    return teams.find((tm) => tm.id === selectedTeamId) || teams[0];
  }, [teams, selectedTeamId]);

  const cacheKey = activeTeam ? `${leagueCode}:${activeTeam.id}` : '';
  const squad = cacheKey ? rosterCache[cacheKey] : undefined;

  useEffect(() => {
    if (!activeTeam) return;
    let mounted = true;

    // Batch prefetch cutouts & detailed positions from TheSportsDB for this team
    prefetchTeamPlayersFromTsdb(activeTeam.name).then((metaMap) => {
      if (!mounted || !Object.keys(metaMap).length) return;
      setDetailedPositions((prev) => {
        const next = { ...prev };
        for (const [k, v] of Object.entries(metaMap)) {
          if (v.position) next[k] = v.position;
        }
        return next;
      });
    });

    if (rosterCache[cacheKey]) return;
    setLoading(true);
    fetchTeamRosterLive(leagueCode, activeTeam.id)
      .then((players) => {
        if (!mounted) return;
        setRosterCache((prev) => ({ ...prev, [cacheKey]: players }));
      })
      .catch(() => {
        if (!mounted) return;
        setRosterCache((prev) => ({ ...prev, [cacheKey]: [] }));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [activeTeam, cacheKey, leagueCode, rosterCache]);

  const handlePositionFound = useCallback((englishName: string, pos: string) => {
    const key = englishName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
    setDetailedPositions((prev) => (prev[key] === pos ? prev : { ...prev, [key]: pos }));
  }, []);

  const grouped = useMemo(() => {
    const groups: Record<SquadGroupKey, Array<SquadPlayer & { effectivePos: string }>> = {
      GK: [],
      CB: [],
      FB: [],
      DF: [],
      CDM: [],
      CM: [],
      CAM: [],
      Winger: [],
      FW: [],
    };
    for (const p of squad || []) {
      const normName = p.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
      const cachedPos = getCachedPlayerMeta(p.name)?.position;
      const effectivePos =
        detailedPositions[normName] || cachedPos || getKnownPlayerPosition(p.name) || p.position;
      groups[positionGroup(effectivePos)].push({ ...p, effectivePos });
    }
    return groups;
  }, [squad, detailedPositions]);

  if (!teams.length) {
    return <div className="empty-state">{t(lang, 'noSquad')}</div>;
  }

  const groupOrder: SquadGroupKey[] = ['GK', 'CB', 'FB', 'DF', 'CDM', 'CM', 'CAM', 'Winger', 'FW'];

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
                <span style={{ fontSize: '0.86rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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
                <img src={activeTeam.logo} alt={activeTeam.name} width={38} height={38} style={{ objectFit: 'contain' }} />
              )}
              <div>
                <h2 className="panel-title">{translateTeamName(activeTeam.name, lang)}</h2>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  {activeTeam.venue ? `${t(lang, 'venue')}: ${activeTeam.venue}` : t(lang, 'squadTitle')}
                </div>
              </div>
            </div>
            <Users size={18} color="#10b981" />
          </div>
        )}

        <div style={{ padding: 16 }}>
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
                        <div key={p.id || p.name} className="player-card">
                          <PlayerAvatar
                            id={p.id}
                            englishName={p.name}
                            displayName={displayName}
                            headshot={p.headshot}
                            jersey={p.jersey}
                            size={44}
                            accentColor="#34d399"
                            onPositionFound={(pos) => handlePositionFound(p.name, pos)}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {displayName}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                              <span style={{ color: '#6ee7b7', fontWeight: 600 }}>
                                {translatePosition(p.effectivePos, lang)}
                              </span>
                              {p.age ? ` · ${p.age}` : ''}
                              {natLabel ? ` · ${natLabel}` : ''}
                            </div>
                          </div>
                        </div>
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
