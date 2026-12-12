import { Star } from 'lucide-react';
import { getLeagueByCode } from '../data/leagues';
import { translateTeamName } from '../i18n/teamNames';
import { t } from '../i18n/translations';
import type { FavoriteTeam, Lang, StandingGroup } from '../types/football';

interface StandingsViewProps {
  leagueCode: string;
  groups: StandingGroup[];
  lang: Lang;
  favoriteIds?: Set<string>;
  onToggleFavorite?: (team: FavoriteTeam) => void;
  onSelectTeam: (leagueCode: string, teamId: string) => void;
}

export function StandingsView({
  leagueCode,
  groups,
  lang,
  favoriteIds,
  onToggleFavorite,
  onSelectTeam,
}: StandingsViewProps) {
  const league = getLeagueByCode(leagueCode);

  if (!groups || groups.length === 0) {
    return <div className="empty-state">{t(lang, 'noStandings')}</div>;
  }

  return (
    <div>
      {groups.map((group) => (
        <section key={`${leagueCode}-${group.name}`} className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              {league?.countryCode} {league?.name[lang] || leagueCode}
              {groups.length > 1 ? ` · ${group.name}` : ''}
            </h2>
          </div>

          <div className="table-wrap">
            <table className="standings-table">
              <thead>
                <tr>
                  <th style={{ width: 52 }}>{t(lang, 'rank')}</th>
                  <th>{t(lang, 'team')}</th>
                  <th className="num">{t(lang, 'played')}</th>
                  <th className="num">{t(lang, 'won')}</th>
                  <th className="num">{t(lang, 'drawn')}</th>
                  <th className="num">{t(lang, 'lost')}</th>
                  <th className="num">{t(lang, 'gd')}</th>
                  <th className="num">{t(lang, 'points')}</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((row) => {
                  const displayName = translateTeamName(row.teamName, lang);
                  const isFav = favoriteIds?.has(row.teamId);
                  const barColor =
                    row.noteColor ||
                    (row.rank <= 4
                      ? '#10b981'
                      : row.rank >= group.rows.length - 2 && group.rows.length >= 18
                        ? '#ef4444'
                        : 'transparent');
                  return (
                    <tr
                      key={row.teamId || row.teamName}
                      style={isFav ? { background: 'rgba(250, 204, 21, 0.08)' } : undefined}
                    >
                      <td>
                        <div className="rank-cell">
                          <span className="zone-bar" style={{ background: barColor }} />
                          {row.rank}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {onToggleFavorite && (
                            <button
                              type="button"
                              onClick={() =>
                                onToggleFavorite({
                                  id: row.teamId,
                                  name: row.teamName,
                                  logo: row.logo,
                                  leagueCode,
                                })
                              }
                              style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                padding: 2,
                                display: 'inline-flex',
                              }}
                              aria-label="Favorite"
                            >
                              <Star
                                size={14}
                                color={isFav ? '#facc15' : 'var(--text-muted)'}
                                fill={isFav ? '#facc15' : 'none'}
                              />
                            </button>
                          )}
                          <button
                            className="team-link-btn"
                            onClick={() => onSelectTeam(leagueCode, row.teamId)}
                          >
                            {row.logo ? (
                              <img src={row.logo} alt={displayName} className="team-logo" loading="lazy" />
                            ) : (
                              <span className="team-logo-placeholder">{displayName.slice(0, 2)}</span>
                            )}
                            <span>{displayName}</span>
                          </button>
                        </div>
                      </td>
                      <td className="num">{row.played}</td>
                      <td className="num">{row.won}</td>
                      <td className="num">{row.drawn}</td>
                      <td className="num">{row.lost}</td>
                      <td
                        className="num"
                        style={{
                          color: row.gd > 0 ? '#34d399' : row.gd < 0 ? '#f87171' : 'inherit',
                        }}
                      >
                        {row.gd > 0 ? `+${row.gd}` : row.gd}
                      </td>
                      <td className="pts">{row.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
