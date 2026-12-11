import { useEffect, useState } from 'react';
import { Loader2, Shield, X } from 'lucide-react';
import { translateEventText, translateEventType, translateStatLabel } from '../i18n/matchTerms';
import { translateTeamName } from '../i18n/teamNames';
import { t } from '../i18n/translations';
import { fetchMatchDetailLive } from '../services/footballApi';
import type { Lang, MatchDetail, MatchItem } from '../types/football';
import { TacticalPitch } from './TacticalPitch';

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

    const loadDetail = (showSpinner: boolean) => {
      if (showSpinner) setLoading(true);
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
    };

    loadDetail(!cachedDetail);

    // Real-time 10-second polling while match is LIVE
    const isLive = match.status.state === 'in';
    const intervalMs = isLive ? 10_000 : 30_000;
    const timer = setInterval(() => loadDetail(false), intervalMs);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [match.id, match.leagueCode, match.status.state]);

  const homeName = translateTeamName(match.home.name, lang);
  const awayName = translateTeamName(match.away.name, lang);
  const isLive = match.status.state === 'in';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="#10b981" />
            <strong>{t(lang, 'matchDetailTitle')}</strong>
            {isLive && (
              <span className="badge-live">
                <span className="dot-red" />
                {match.status.clock || t(lang, 'liveBadge')}
              </span>
            )}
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
              <div style={{ fontSize: '0.76rem', color: isLive ? '#fca5a5' : 'var(--accent)', marginTop: 4, fontWeight: 700 }}>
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
              <TacticalPitch match={match} rosters={detail.rosters} lang={lang} />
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
              {detail.teamStats[0].statistics.slice(0, 14).map((stat, idx) => {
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
