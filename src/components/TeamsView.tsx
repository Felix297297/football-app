import { useEffect, useMemo, useState } from 'react';
import { Loader2, Users } from 'lucide-react';
import { translatePlayerName } from '../i18n/playerNames';
import { translateTeamName } from '../i18n/teamNames';
import { t, translatePosition } from '../i18n/translations';
import { fetchTeamRosterLive } from '../services/footballApi';
import type { Lang, SquadPlayer, TeamInfo } from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface TeamsViewProps {
  leagueCode: string;
  teams: TeamInfo[];
  selectedTeamId: string | null;
  lang: Lang;
  onSelectTeamId: (teamId: string) => void;
}

function positionBucket(pos: string): 'GK' | 'DF' | 'MF' | 'FW' {
  const p = (pos || '').toUpperCase();
  if (p === 'G' || p === 'GK' || p.includes('GOAL')) return 'GK';
  if (p === 'D' || p === 'DF' || p.includes('DEF') || p.includes('BACK')) return 'DF';
  if (p === 'M' || p === 'MF' || p.includes('MID')) return 'MF';
  return 'FW';
}

export function TeamsView({
  leagueCode,
  teams,
  selectedTeamId,
  lang,
  onSelectTeamId,
}: TeamsViewProps) {
  const [rosterCache, setRosterCache] = useState<Record<string, SquadPlayer[]>>({});
  const [loading, setLoading] = useState(false);

  const activeTeam = useMemo(() => {
    if (!teams.length) return null;
    return teams.find((tm) => tm.id === selectedTeamId) || teams[0];
  }, [teams, selectedTeamId]);

  const cacheKey = activeTeam ? `${leagueCode}:${activeTeam.id}` : '';
  const squad = cacheKey ? rosterCache[cacheKey] : undefined;

  useEffect(() => {
    if (!activeTeam || rosterCache[cacheKey]) return;
    let mounted = true;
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

  const grouped = useMemo(() => {
    const groups: Record<'GK' | 'DF' | 'MF' | 'FW', SquadPlayer[]> = {
      GK: [],
      DF: [],
      MF: [],
      FW: [],
    };
    for (const p of squad || []) {
      groups[positionBucket(p.position)].push(p);
    }
    return groups;
  }, [squad]);

  if (!teams.length) {
    return <div className="empty-state">{t(lang, 'noSquad')}</div>;
  }

  return (
    <div className="teams-layout">
      <aside className="panel" style={{ marginBottom: 0 }}>
        <div className="panel-header">
          <span className="panel-title">{t(lang, 'team')} ({teams.length})</span>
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
            (['GK', 'DF', 'MF', 'FW'] as const).map((bucket) =>
              grouped[bucket].length > 0 ? (
                <div key={bucket} className="squad-group">
                  <div className="squad-group-title">
                    {translatePosition(bucket, lang)} ({grouped[bucket].length})
                  </div>
                  <div className="player-grid">
                    {grouped[bucket].map((p) => {
                      const displayName = translatePlayerName(p.name, lang);
                      return (
                        <div key={p.id || p.name} className="player-card">
                          <PlayerAvatar
                            id={p.id}
                            headshot={p.headshot}
                            jersey={p.jersey}
                            name={displayName}
                            size={40}
                            accentColor="#34d399"
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {displayName}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                              {translatePosition(p.position, lang)}
                              {p.age ? ` · ${p.age}` : ''}
                              {p.nationality ? ` · ${p.nationality}` : ''}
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
