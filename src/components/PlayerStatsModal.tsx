import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Loader2, X } from 'lucide-react';
import { getLeagueByCode } from '../data/leagues';
import { getKnownPlayerPosition, translatePlayerName } from '../i18n/playerNames';
import { translateTeamName } from '../i18n/teamNames';
import { t, translateNationality, translatePosition } from '../i18n/translations';
import { fetchPlayerProfileLive } from '../services/footballApi';
import {
  batchEnrichPlayers,
  getCachedPlayerMeta,
  subscribePlayerMeta,
} from '../services/playerEnrichment';
import type { Lang, PlayerProfile, SelectedPlayerSeed } from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface PlayerStatsModalProps {
  seed: SelectedPlayerSeed;
  lang: Lang;
  onClose: () => void;
}

function formatMetricHeight(raw: string | undefined, lang: Lang): string | undefined {
  if (!raw) return undefined;
  if (lang === 'en') return raw;
  const m = raw.match(/(\d+)'\s*(\d+)/);
  if (m) {
    const cm = Math.round((Number(m[1]) * 12 + Number(m[2])) * 2.54);
    return `${cm} cm`;
  }
  return raw;
}

function formatMetricWeight(raw: string | undefined, lang: Lang): string | undefined {
  if (!raw) return undefined;
  if (lang === 'en') return raw;
  const m = raw.match(/(\d+)\s*lbs/i);
  if (m) {
    const kg = Math.round(Number(m[1]) * 0.453592);
    return `${kg} kg`;
  }
  return raw;
}

function localizeCompetitionName(name: string, slug: string, lang: Lang): string {
  const known = getLeagueByCode(slug);
  if (known) return `${known.countryCode} ${known.shortName[lang]}`;
  if (lang === 'en') return name;
  return name
    .replace(/English Premier League/i, lang === 'zh-HK' ? '英超' : 'プレミアリーグ')
    .replace(/Spanish LALIGA/i, lang === 'zh-HK' ? '西甲' : 'ラ・リーガ')
    .replace(/German Bundesliga/i, lang === 'zh-HK' ? '德甲' : 'ブンデスリーガ')
    .replace(/Italian Serie A/i, lang === 'zh-HK' ? '意甲' : 'セリエA')
    .replace(/French Ligue 1/i, lang === 'zh-HK' ? '法甲' : 'リーグ・アン')
    .replace(/UEFA Champions League|Champions League/i, lang === 'zh-HK' ? '歐冠' : 'UCL')
    .replace(/UEFA Europa League|Europa League/i, lang === 'zh-HK' ? '歐霸' : 'UEL')
    .replace(/UEFA Nations League/i, lang === 'zh-HK' ? '歐國聯' : 'UNL')
    .replace(/FIFA World Cup/i, lang === 'zh-HK' ? '世界盃' : 'W杯')
    .replace(/International Friendly/i, lang === 'zh-HK' ? '國際友誼賽' : '国際親善試合')
    .replace(/English FA Cup/i, lang === 'zh-HK' ? '英格蘭足總盃' : 'FAカップ')
    .replace(/English Carabao Cup/i, lang === 'zh-HK' ? '英格蘭聯賽盃' : 'カラバオカップ')
    .replace(/Copa del Rey/i, lang === 'zh-HK' ? '西班牙國王盃' : 'コパ・デル・レイ')
    .replace(/Coppa Italia/i, lang === 'zh-HK' ? '意大利盃' : 'コッパ・イタリア')
    .replace(/DFB-Pokal/i, lang === 'zh-HK' ? '德國盃' : 'DFBポカール');
}

export function PlayerStatsModal({ seed, lang, onClose }: PlayerStatsModalProps) {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedComp, setSelectedComp] = useState<string>('all');
  const [, setMetaTick] = useState(0);

  useEffect(() => {
    const unsub = subscribePlayerMeta(() => setMetaTick((v) => v + 1));
    batchEnrichPlayers([seed.name], seed.teamName);
    return unsub;
  }, [seed.name, seed.teamName]);

  useEffect(() => {
    if (!seed.id) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setSelectedComp('all');
    fetchPlayerProfileLive(seed.id)
      .then((res) => {
        if (active) setProfile(res);
      })
      .catch(() => {
        if (active) setProfile(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [seed.id]);

  const englishName = profile?.name || seed.name;
  const displayName = translatePlayerName(englishName, lang);
  const jersey = profile?.jersey || seed.jersey;
  const teamName = profile?.teamName || seed.teamName || '';
  const teamLogo = profile?.teamLogo || seed.teamLogo || '';
  const age = profile?.age ?? seed.age;
  const nationality = translateNationality(profile?.nationality || seed.nationality, lang);
  const height = formatMetricHeight(profile?.height, lang);
  const weight = formatMetricWeight(profile?.weight, lang);

  const finePos =
    getKnownPlayerPosition(englishName) ||
    getCachedPlayerMeta(englishName)?.position ||
    seed.position ||
    profile?.position ||
    '';

  const isGK = profile?.isGoalkeeper || /goal|^gk?$|^龍門$/i.test(finePos);

  const aggregatedStats = useMemo(() => {
    const splits = profile?.splits || [];
    const targetSplits =
      selectedComp === 'all'
        ? splits
        : splits.filter((s) => `${s.leagueSlug}:${s.competition}` === selectedComp);

    const totals: Record<string, number> = {};
    for (const sp of targetSplits) {
      for (const [k, v] of Object.entries(sp.stats)) {
        totals[k] = (totals[k] || 0) + v;
      }
    }
    return totals;
  }, [profile, selectedComp]);

  const statTiles = useMemo(() => {
    const s = aggregatedStats;
    if (isGK) {
      const starts = s.starts ?? 0;
      const saves = s.saves ?? 0;
      const conceded = s.goalsConceded ?? 0;
      const faced = saves + conceded;
      const savePct = faced > 0 ? `${((saves / faced) * 100).toFixed(1)}%` : '-';
      const gp = faced > 0 ? Number((faced * 0.31 - conceded).toFixed(1)) : 0;
      const gpStr = faced > 0 ? `${gp > 0 ? '+' : ''}${gp.toFixed(1)}` : '-';
      const gaPerMatch = starts > 0 ? (conceded / starts).toFixed(2) : '-';

      return [
        { label: t(lang, 'statStarts'), value: starts, accent: '#f8fafc' },
        { label: t(lang, 'statSaves'), value: saves, accent: '#38bdf8' },
        { label: t(lang, 'statCleanSheets'), value: s.cleanSheet ?? 0, accent: '#34d399' },
        { label: t(lang, 'statSavePct'), value: savePct, accent: '#6ee7b7' },
        {
          label: t(lang, 'statGoalsPrevented'),
          value: gpStr,
          accent: gp >= 0 ? '#34d399' : '#f87171',
        },
        { label: t(lang, 'statGoalsConceded'), value: conceded, accent: '#f87171' },
        { label: t(lang, 'statGAPerMatch'), value: gaPerMatch, accent: '#cbd5e1' },
        { label: t(lang, 'statYellow'), value: s.yellowCards ?? 0, accent: '#facc15' },
        { label: t(lang, 'statRed'), value: s.redCards ?? 0, accent: '#ef4444' },
      ];
    }

    const shots = s.totalShots ?? 0;
    const sog = s.shotsOnTarget ?? 0;
    const shotAcc = shots > 0 ? `${Math.round((sog / shots) * 100)}%` : '-';

    return [
      { label: t(lang, 'statStarts'), value: s.starts ?? 0, accent: '#f8fafc' },
      { label: t(lang, 'statGoals'), value: s.totalGoals ?? 0, accent: '#34d399' },
      { label: t(lang, 'statAssists'), value: s.goalAssists ?? 0, accent: '#38bdf8' },
      { label: t(lang, 'statShots'), value: shots, accent: '#cbd5e1' },
      { label: t(lang, 'statSOG'), value: sog, accent: '#a78bfa' },
      { label: t(lang, 'statShotAcc'), value: shotAcc, accent: '#6ee7b7' },
      { label: t(lang, 'statYellow'), value: s.yellowCards ?? 0, accent: '#facc15' },
      { label: t(lang, 'statRed'), value: s.redCards ?? 0, accent: '#ef4444' },
      { label: t(lang, 'statFoulsC'), value: s.foulsCommitted ?? 0, accent: '#94a3b8' },
      { label: t(lang, 'statFoulsS'), value: s.foulsSuffered ?? 0, accent: '#94a3b8' },
      { label: t(lang, 'statOffsides'), value: s.offsides ?? 0, accent: '#94a3b8' },
    ];
  }, [aggregatedStats, isGK, lang]);

  return (
    <div className="modal-backdrop" style={{ zIndex: 100 }} onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={18} color="#10b981" />
            <strong>{t(lang, 'playerStatsTitle')}</strong>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t(lang, 'close')}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Player Hero Banner */}
          <div className="player-modal-hero">
            <PlayerAvatar
              id={seed.id}
              englishName={englishName}
              displayName={displayName}
              headshot={seed.headshot}
              jersey={jersey}
              size={76}
              accentColor="#34d399"
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{displayName}</h2>
                {finePos && (
                  <span className="news-source">{translatePosition(finePos, lang)}</span>
                )}
              </div>

              {teamName && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    marginTop: 6,
                    fontSize: '0.86rem',
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                  }}
                >
                  {teamLogo && (
                    <img
                      src={teamLogo}
                      alt={teamName}
                      width={20}
                      height={20}
                      style={{ objectFit: 'contain' }}
                    />
                  )}
                  <span>{translateTeamName(teamName, lang)}</span>
                  {jersey && <span style={{ color: 'var(--text-muted)' }}>#{jersey}</span>}
                </div>
              )}

              <div className="player-bio-pills">
                {age != null && (
                  <span className="player-bio-pill">
                    {lang === 'zh-HK' ? `${age} 歲` : lang === 'ja' ? `${age}歳` : `Age ${age}`}
                  </span>
                )}
                {nationality && <span className="player-bio-pill">{nationality}</span>}
                {height && <span className="player-bio-pill">{height}</span>}
                {weight && <span className="player-bio-pill">{weight}</span>}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">
              <Loader2 size={24} className="spin" style={{ marginBottom: 8 }} />
              <div>{t(lang, 'loadingPlayerStats')}</div>
            </div>
          ) : profile && profile.splits.length > 0 ? (
            <>
              {/* Competition switcher pills */}
              <div className="league-scroll" style={{ marginBottom: 14 }}>
                <button
                  className={`league-chip ${selectedComp === 'all' ? 'active' : ''}`}
                  onClick={() => setSelectedComp('all')}
                >
                  {t(lang, 'allCompetitions')}
                </button>
                {profile.splits.map((sp) => {
                  const key = `${sp.leagueSlug}:${sp.competition}`;
                  return (
                    <button
                      key={key}
                      className={`league-chip ${selectedComp === key ? 'active' : ''}`}
                      onClick={() => setSelectedComp(key)}
                    >
                      {localizeCompetitionName(sp.competition, sp.leagueSlug, lang)}
                    </button>
                  );
                })}
              </div>

              {/* Big Stat Tiles Grid */}
              <div className="player-stat-tiles">
                {statTiles.map((tile) => (
                  <div key={tile.label} className="player-stat-tile">
                    <div className="player-stat-tile-val" style={{ color: tile.accent }}>
                      {tile.value}
                    </div>
                    <div className="player-stat-tile-lbl">{tile.label}</div>
                  </div>
                ))}
              </div>

              {/* Competition Breakdown Table */}
              <div className="panel" style={{ marginTop: 16, marginBottom: 0 }}>
                <div className="panel-header" style={{ padding: '10px 14px' }}>
                  <span className="panel-title" style={{ fontSize: '0.88rem' }}>
                    {t(lang, 'compBreakdown')}
                  </span>
                </div>
                <div className="table-wrap">
                  <table className="standings-table">
                    <thead>
                      <tr>
                        <th>{t(lang, 'colCompetition')}</th>
                        <th className="num">{t(lang, 'statStarts')}</th>
                        {isGK ? (
                          <>
                            <th className="num">{t(lang, 'statCleanSheets')}</th>
                            <th className="num">{t(lang, 'statSaves')}</th>
                            <th className="num">{t(lang, 'statGoalsConceded')}</th>
                          </>
                        ) : (
                          <>
                            <th className="num">{t(lang, 'colGoals')}</th>
                            <th className="num">{t(lang, 'colAssists')}</th>
                            <th className="num">{t(lang, 'statShots')}</th>
                            <th className="num">{t(lang, 'statSOG')}</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {profile.splits.map((sp, i) => (
                        <tr key={`${sp.leagueSlug}-${i}`}>
                          <td style={{ fontWeight: 600, fontSize: '0.82rem' }}>
                            {localizeCompetitionName(sp.competition, sp.leagueSlug, lang)}
                          </td>
                          <td className="num">{sp.stats.starts ?? 0}</td>
                          {isGK ? (
                            <>
                              <td className="pts" style={{ color: '#34d399' }}>
                                {sp.stats.cleanSheet ?? 0}
                              </td>
                              <td className="num">{sp.stats.saves ?? 0}</td>
                              <td className="num">{sp.stats.goalsConceded ?? 0}</td>
                            </>
                          ) : (
                            <>
                              <td className="pts" style={{ color: '#34d399' }}>
                                {sp.stats.totalGoals ?? 0}
                              </td>
                              <td className="num" style={{ color: '#38bdf8', fontWeight: 700 }}>
                                {sp.stats.goalAssists ?? 0}
                              </td>
                              <td className="num">{sp.stats.totalShots ?? 0}</td>
                              <td className="num">{sp.stats.shotsOnTarget ?? 0}</td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="empty-state">{t(lang, 'noPlayerStats')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
