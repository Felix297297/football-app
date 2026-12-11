import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Loader2, Shield, X } from 'lucide-react';
import { translateEventText, translateEventType, translateStatLabel } from '../i18n/matchTerms';
import { translatePlayerName } from '../i18n/playerNames';
import { translateTeamName } from '../i18n/teamNames';
import { t, translatePosition } from '../i18n/translations';
import { fetchMatchDetailLive } from '../services/footballApi';
import type { Lang, MatchDetail, MatchItem } from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface MatchDetailModalProps {
  match: MatchItem;
  cachedDetail?: MatchDetail;
  lang: Lang;
  onClose: () => void;
  onDetailLoaded: (matchId: string, detail: MatchDetail) => void;
}

export function MatchDetailModal({
  match,
  cachedDetail,
  lang,
  onClose,
  onDetailLoaded,
}: MatchDetailModalProps) {
  const [detail, setDetail] = useState<MatchDetail | undefined>(cachedDetail);
  const [loading, setLoading] = useState(!cachedDetail);
  const [tab, setTab] = useState<'lineups' | 'events' | 'stats'>('lineups');

  useEffect(() => {
    let active = true;
    setLoading(!cachedDetail);
    fetchMatchDetailLive(match.leagueCode, match.id)
      .then((fresh) => {
        if (!active) return;
        setDetail(fresh);
        onDetailLoaded(match.id, fresh);
      })
      .catch(() => {
        // Keep cached detail if offline
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [match.id, match.leagueCode]);

  const homeName = translateTeamName(match.home.name, lang);
  const awayName = translateTeamName(match.away.name, lang);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="#10b981" />
            <strong>{t(lang, 'matchDetailTitle')}</strong>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t(lang, 'close')}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Scoreboard banner */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              alignItems: 'center',
              gap: 12,
              background: 'var(--bg-card)',
              padding: 16,
              borderRadius: 14,
              border: '1px solid var(--border-subtle)',
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center' }}>
              {match.home.logo && <img src={match.home.logo} alt={homeName} width={44} height={44} style={{ objectFit: 'contain' }} />}
              <strong style={{ fontSize: '0.95rem' }}>{homeName}</strong>
            </div>

            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, letterSpacing: '0.04em' }}>
                {match.status.state === 'pre'
                  ? 'VS'
                  : `${match.home.score ?? 0} - ${match.away.score ?? 0}`}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--accent)', marginTop: 4 }}>
                {match.status.clock || match.status.detail || t(lang, 'scheduledBadge')}
              </div>
              {match.venue && (
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  {match.venue}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center' }}>
              {match.away.logo && <img src={match.away.logo} alt={awayName} width={44} height={44} style={{ objectFit: 'contain' }} />}
              <strong style={{ fontSize: '0.95rem' }}>{awayName}</strong>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="filter-row">
            <button
              className={`filter-chip ${tab === 'lineups' ? 'active' : ''}`}
              onClick={() => setTab('lineups')}
            >
              {t(lang, 'tabLineups')}
            </button>
            <button
              className={`filter-chip ${tab === 'events' ? 'active' : ''}`}
              onClick={() => setTab('events')}
            >
              {t(lang, 'tabEvents')} ({detail?.keyEvents?.length || 0})
            </button>
            <button
              className={`filter-chip ${tab === 'stats' ? 'active' : ''}`}
              onClick={() => setTab('stats')}
            >
              {t(lang, 'tabStats')}
            </button>
          </div>

          {loading ? (
            <div className="empty-state">
              <Loader2 size={24} className="spin" style={{ marginBottom: 8 }} />
              <div>{t(lang, 'loadingDetail')}</div>
            </div>
          ) : tab === 'lineups' ? (
            detail?.rosters?.length ? (
              <div className="pitch-box">
                <div className="pitch-grid">
                  {detail.rosters.map((roster) => (
                    <div key={roster.teamId || roster.teamName} className="lineup-column">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <strong style={{ fontSize: '0.95rem' }}>
                          {translateTeamName(roster.teamName, lang)}
                        </strong>
                        {roster.formation && (
                          <span className="news-source">
                            {t(lang, 'formation')} {roster.formation}
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: '0.75rem', color: '#6ee7b7', fontWeight: 700, marginTop: 6 }}>
                        {t(lang, 'starters')} ({roster.starters.length})
                      </div>
                      <div className="lineup-list">
                        {roster.starters.map((p) => {
                          const displayName = translatePlayerName(p.name, lang);
                          return (
                            <div key={p.id || p.name} className="lineup-player-row">
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                                <PlayerAvatar
                                  id={p.id}
                                  headshot={p.headshot}
                                  jersey={p.jersey}
                                  name={displayName}
                                  size={30}
                                  accentColor="#34d399"
                                />
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {displayName}
                                </span>
                                {p.subbedOut && (
                                  <span style={{ color: '#f87171', display: 'inline-flex', alignItems: 'center', fontSize: '0.7rem' }} title={t(lang, 'subOut')}>
                                    <ArrowDownLeft size={13} />
                                  </span>
                                )}
                              </span>
                              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', flexShrink: 0 }}>
                                {translatePosition(p.position, lang)}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 700, marginTop: 14 }}>
                        {t(lang, 'substitutes')} ({roster.substitutes.length})
                      </div>
                      <div className="lineup-list">
                        {roster.substitutes.map((p) => {
                          const displayName = translatePlayerName(p.name, lang);
                          return (
                            <div key={p.id || p.name} className="lineup-player-row">
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                                <PlayerAvatar
                                  id={p.id}
                                  headshot={p.headshot}
                                  jersey={p.jersey}
                                  name={displayName}
                                  size={30}
                                  accentColor="#fbbf24"
                                />
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {displayName}
                                </span>
                                {p.subbedIn && (
                                  <span style={{ color: '#34d399', display: 'inline-flex', alignItems: 'center', fontSize: '0.7rem' }} title={t(lang, 'subIn')}>
                                    <ArrowUpRight size={13} />
                                  </span>
                                )}
                              </span>
                              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', flexShrink: 0 }}>
                                {translatePosition(p.position, lang)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="empty-state">{t(lang, 'lineupPending')}</div>
            )
          ) : tab === 'events' ? (
            detail?.keyEvents?.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {detail.keyEvents.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: ev.scoringPlay ? 'rgba(16, 185, 129, 0.14)' : 'var(--bg-card)',
                      border: `1px solid ${ev.scoringPlay ? 'rgba(16, 185, 129, 0.45)' : 'var(--border-subtle)'}`,
                    }}
                  >
                    <strong style={{ color: '#34d399', minWidth: 44 }}>{ev.clock || '-'}</strong>
                    <div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                        {translateEventType(ev.type, lang)}{' '}
                        {ev.teamName ? `· ${translateTeamName(ev.teamName, lang)}` : ''}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {translateEventText(ev.text, lang)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">{t(lang, 'noEvents')}</div>
            )
          ) : detail?.teamStats?.length === 2 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {detail.teamStats[0].statistics.slice(0, 12).map((stat, idx) => {
                const awayStat = detail.teamStats[1].statistics[idx];
                return (
                  <div
                    key={stat.name || idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '64px 1fr 64px',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 12px',
                      background: 'var(--bg-card)',
                      borderRadius: 10,
                      fontSize: '0.85rem',
                    }}
                  >
                    <strong style={{ color: '#34d399' }}>{stat.value}</strong>
                    <span style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                      {translateStatLabel(stat.label, stat.name, lang)}
                    </span>
                    <strong style={{ textAlign: 'right', color: '#60a5fa' }}>{awayStat?.value ?? '-'}</strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">{t(lang, 'noStats')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
