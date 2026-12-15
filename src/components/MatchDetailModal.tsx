import { useEffect, useState } from 'react';
import { Loader2, Shield, Star, X } from 'lucide-react';
import { translateEventText, translateEventType, translateStatLabel } from '../i18n/matchTerms';
import { translateTeamName } from '../i18n/teamNames';
import { t } from '../i18n/translations';
import { fetchMatchDetailLive } from '../services/footballApi';
import type {
  FavoriteTeam,
  Lang,
  MatchDetail,
  MatchItem,
  SelectedPlayerSeed,
} from '../types/football';
import { localizeMatchStatusDetail } from './MatchCard';
import { TacticalPitch } from './TacticalPitch';

interface MatchDetailModalProps {
  match: MatchItem;
  cachedDetail?: MatchDetail;
  homeRecord?: string;
  awayRecord?: string;
  favoriteIds?: Set<string>;
  onToggleFavorite?: (team: FavoriteTeam) => void;
  onSelectPlayer?: (player: SelectedPlayerSeed) => void;
  lang: Lang;
  onClose: () => void;
  onDetailLoaded: (matchId: string, detail: MatchDetail) => void;
}

function parseStatNumber(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = String(raw).replace(/%/g, '').trim();
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function formatStatDisplay(raw: string | undefined, statName: string): string {
  if (!raw) return '0';
  const num = parseFloat(raw);
  // ESPN sometimes sends decimal ratios like "0.5" for shotPct / passPct
  if (
    /pct|accuracy|%/i.test(statName) &&
    !raw.includes('%') &&
    Number.isFinite(num) &&
    num > 0 &&
    num <= 1
  ) {
    return `${Math.round(num * 100)}%`;
  }
  return raw;
}

export function MatchDetailModal({
  match,
  cachedDetail,
  homeRecord,
  awayRecord,
  favoriteIds,
  onToggleFavorite,
  onSelectPlayer,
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
  const isPre = match.status.state === 'pre';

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
          {/* Apple Sports style Scoreboard Header */}
          <div className="apple-modal-hero">
            <div className="apple-modal-team">
              {!isPre && (
                <div className="apple-modal-bigscore">{match.home.score ?? 0}</div>
              )}
              {match.home.logo && (
                <img src={match.home.logo} alt={homeName} width={46} height={46} style={{ objectFit: 'contain' }} />
              )}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <strong style={{ fontSize: '0.96rem' }}>{homeName}</strong>
                {onToggleFavorite && (
                  <button
                    type="button"
                    onClick={() =>
                      onToggleFavorite({
                        id: match.home.id,
                        name: match.home.name,
                        logo: match.home.logo,
                        leagueCode: match.leagueCode,
                      })
                    }
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'inline-flex' }}
                  >
                    <Star
                      size={14}
                      color={favoriteIds?.has(match.home.id) ? '#facc15' : 'var(--text-muted)'}
                      fill={favoriteIds?.has(match.home.id) ? '#facc15' : 'none'}
                    />
                  </button>
                )}
              </div>
              {homeRecord && <span className="apple-wdl-sub">{homeRecord}</span>}
            </div>

            <div style={{ textAlign: 'center' }}>
              {isPre ? (
                <div style={{ fontSize: '1.6rem', fontWeight: 900, letterSpacing: '0.04em' }}>VS</div>
              ) : null}
              <div
                style={{
                  fontSize: '0.84rem',
                  color: isLive ? '#fca5a5' : 'var(--text-primary)',
                  fontWeight: 700,
                }}
              >
                {localizeMatchStatusDetail(
                  match.status.clock || match.status.detail,
                  match.status.state,
                  lang
                ) || t(lang, 'scheduledBadge')}
              </div>
              {match.venue && (
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 6 }}>
                  {match.venue}
                </div>
              )}
            </div>

            <div className="apple-modal-team">
              {!isPre && (
                <div className="apple-modal-bigscore">{match.away.score ?? 0}</div>
              )}
              {match.away.logo && (
                <img src={match.away.logo} alt={awayName} width={46} height={46} style={{ objectFit: 'contain' }} />
              )}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <strong style={{ fontSize: '0.96rem' }}>{awayName}</strong>
                {onToggleFavorite && (
                  <button
                    type="button"
                    onClick={() =>
                      onToggleFavorite({
                        id: match.away.id,
                        name: match.away.name,
                        logo: match.away.logo,
                        leagueCode: match.leagueCode,
                      })
                    }
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'inline-flex' }}
                  >
                    <Star
                      size={14}
                      color={favoriteIds?.has(match.away.id) ? '#facc15' : 'var(--text-muted)'}
                      fill={favoriteIds?.has(match.away.id) ? '#facc15' : 'none'}
                    />
                  </button>
                )}
              </div>
              {awayRecord && <span className="apple-wdl-sub">{awayRecord}</span>}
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
              <TacticalPitch
                match={match}
                rosters={detail.rosters}
                lang={lang}
                onSelectPlayer={onSelectPlayer}
              />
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
            <div className="apple-stats-card">
              <div className="apple-stats-title">{t(lang, 'tabStats')}</div>
              {detail.teamStats[0].statistics.slice(0, 14).map((stat, idx) => {
                const awayStat = detail.teamStats[1].statistics[idx];
                const homeRaw = formatStatDisplay(stat.value, stat.name || stat.label);
                const awayRaw = formatStatDisplay(awayStat?.value, stat.name || stat.label);

                const hNum = Math.abs(parseStatNumber(homeRaw));
                const aNum = Math.abs(parseStatNumber(awayRaw));
                const total = hNum + aNum;
                const hPct = total > 0 ? Math.max(6, Math.round((hNum / total) * 100)) : 50;
                const aPct = total > 0 ? Math.max(6, 100 - hPct) : 50;

                const homeLeads = hNum >= aNum && total > 0;
                const awayLeads = aNum >= hNum && total > 0;

                return (
                  <div key={stat.name || idx} className="apple-stat-row">
                    <div className="apple-stat-top">
                      <span className={`apple-stat-val ${homeLeads ? 'lead' : ''}`}>
                        {homeRaw}
                      </span>
                      <span className="apple-stat-label">
                        {translateStatLabel(stat.label, stat.name, lang)}
                      </span>
                      <span className={`apple-stat-val ${awayLeads ? 'lead' : ''}`}>
                        {awayRaw}
                      </span>
                    </div>

                    <div className="apple-stat-bars">
                      <div
                        className={`apple-stat-bar left ${homeLeads ? 'lead-home' : 'trail'}`}
                        style={{ width: `${hPct}%` }}
                      />
                      <div
                        className={`apple-stat-bar right ${awayLeads ? 'lead-away' : 'trail'}`}
                        style={{ width: `${aPct}%` }}
                      />
                    </div>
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
