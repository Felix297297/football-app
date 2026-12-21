import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Briefcase } from 'lucide-react';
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
import {
  batchEnrichPlayers,
  getCachedPlayerMeta,
  subscribePlayerMeta,
} from '../services/playerEnrichment';
import type {
  Lang,
  LineupPlayer,
  MatchItem,
  SelectedPlayerSeed,
  TeamLineup,
} from '../types/football';
import { PlayerAvatar } from './PlayerAvatar';

interface TacticalPitchProps {
  match: MatchItem;
  rosters: TeamLineup[];
  lang: Lang;
  onSelectPlayer?: (player: SelectedPlayerSeed) => void;
}

function getDepthScore(p: LineupPlayer): number {
  const raw = (p.position || '').trim().toUpperCase();
  if (raw === 'LF' || raw === 'RF' || raw === 'F-L' || raw === 'F-R' || raw === 'CF-L' || raw === 'CF-R') {
    return 4.8;
  }
  const code = normalizePositionCode(p.position);
  if (code === 'GK' || p.formationPlace === 1) return 0;
  if (code === 'CB' || code === 'LB' || code === 'RB' || code === 'DF') return 1;
  if (code === 'LWB' || code === 'RWB') return 1.5;
  if (code === 'CDM') return 2;
  if (code === 'CM' || code === 'LM' || code === 'RM' || code === 'MF') return 3;
  if (code === 'CAM' || code === 'LW' || code === 'RW') return 4;
  if (code === 'SS') return 4.5;
  if (code === 'ST' || code === 'FW') return 5;
  return p.formationPlace ? Math.min(5, Math.floor(p.formationPlace / 2)) : 3;
}

function getSideScore(p: LineupPlayer): number {
  const raw = (p.position || '').trim().toUpperCase();
  // Far-left touchline roles (-2) MUST sort outside inner-left (-1) so LB/LW/LF never swap with LCB/ST!
  if (
    raw === 'LB' ||
    raw === 'LWB' ||
    raw === 'LM' ||
    raw === 'LW' ||
    raw === 'LF' ||
    raw === 'F-L' ||
    raw === 'AM-L' ||
    raw.includes('LEFT WING') ||
    raw.includes('LEFT FORWARD') ||
    raw.includes('LEFT-BACK') ||
    raw.includes('LEFT BACK')
  ) {
    return -2;
  }
  // Far-right touchline roles (+2) MUST sort outside inner-right (+1) so RB/RW/RF never swap with RCB/ST!
  if (
    raw === 'RB' ||
    raw === 'RWB' ||
    raw === 'RM' ||
    raw === 'RW' ||
    raw === 'RF' ||
    raw === 'F-R' ||
    raw === 'AM-R' ||
    raw.includes('RIGHT WING') ||
    raw.includes('RIGHT FORWARD') ||
    raw.includes('RIGHT-BACK') ||
    raw.includes('RIGHT BACK')
  ) {
    return 2;
  }
  // Inner-left roles (LCB, LDM, LCM, LCF)
  if (raw.endsWith('-L') || raw === 'LCB' || raw === 'LDM' || raw === 'LCM' || raw === 'LCF' || raw.includes('LEFT')) {
    return -1;
  }
  // Inner-right roles (RCB, RDM, RCM, RCF)
  if (raw.endsWith('-R') || raw === 'RCB' || raw === 'RDM' || raw === 'RCM' || raw === 'RCF' || raw.includes('RIGHT')) {
    return 1;
  }
  // Pure center roles (CF, ST, F, AM, CM, CD) MUST stay centered (0)
  if (raw === 'F' || raw === 'CF' || raw === 'ST' || raw === 'AM' || raw === 'CAM' || raw === 'CD' || raw === 'CB') {
    return 0;
  }
  // Fallback to standard ESPN formationPlace shirt positions:
  if (p.formationPlace === 3 || p.formationPlace === 11) return -2;
  if (p.formationPlace === 6) return -1;
  if (p.formationPlace === 4) return -0.5;
  if (p.formationPlace === 8) return 0.5;
  if (p.formationPlace === 5) return 1;
  if (p.formationPlace === 2 || p.formationPlace === 7) return 2;
  return 0;
}

function buildFormationRows(starters: LineupPlayer[], formation: string): LineupPlayer[][] {
  if (!starters.length) return [];

  // Parse formation string like "4-2-3-1" -> [1, 4, 2, 3, 1]
  const parsedCounts = (formation || '')
    .split('-')
    .map((n) => parseInt(n.trim(), 10))
    .filter((n) => !Number.isNaN(n) && n > 0);

  const rowCounts =
    parsedCounts.length >= 2 && parsedCounts.reduce((a, b) => a + b, 0) === starters.length - 1
      ? [1, ...parsedCounts]
      : starters.length === 11
        ? [1, 4, 3, 3]
        : [1, Math.max(1, starters.length - 1)];

  // Sort starters from goalkeeper (bottom) up to strikers (top)
  const ordered = [...starters].sort((a, b) => {
    const depthDiff = getDepthScore(a) - getDepthScore(b);
    if (depthDiff !== 0) return depthDiff;
    return (a.formationPlace ?? 99) - (b.formationPlace ?? 99);
  });

  const rows: LineupPlayer[][] = [];
  let cursor = 0;
  for (const count of rowCounts) {
    const slice = ordered.slice(cursor, cursor + count);
    // Sort each horizontal line left -> center -> right
    slice.sort((a, b) => getSideScore(a) - getSideScore(b));
    if (slice.length) rows.push(slice);
    cursor += count;
  }

  // Any leftover players appended to top row
  if (cursor < ordered.length && rows.length) {
    rows[rows.length - 1].push(...ordered.slice(cursor));
  }

  // Reverse so forwards are at top of vertical pitch and goalkeeper is at bottom (like Apple Sports)
  return rows.reverse();
}

export function TacticalPitch({ match, rosters, lang, onSelectPlayer }: TacticalPitchProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [, setMetaTick] = useState(0);
  const [coach, setCoach] = useState<CoachInfo | null>(null);
  const activeRoster = rosters[selectedIdx] || rosters[0];

  useEffect(() => {
    const unsub = subscribePlayerMeta(() => setMetaTick((v) => v + 1));
    for (const r of rosters) {
      const names = [...r.starters, ...r.substitutes].map((p) => p.name);
      batchEnrichPlayers(names, r.teamName);
    }
    return unsub;
  }, [rosters]);

  useEffect(() => {
    const teamName = activeRoster?.teamName;
    if (!teamName) {
      setCoach(null);
      return;
    }
    const cached = getCachedCoach(teamName, match.leagueCode);
    setCoach(cached || null);
    if (cached !== undefined) return;

    let active = true;
    fetchTeamCoachLive(teamName, match.leagueCode)
      .then((info) => {
        if (active) setCoach(info);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeRoster?.teamName, match.leagueCode]);

  const isHome = selectedIdx === 0;
  const activeLogo = isHome ? match.home.logo : match.away.logo;
  const circleBg = isHome ? '#facc15' : '#38bdf8';
  const pitchTint = isHome
    ? 'linear-gradient(180deg, #1b4332 0%, #14532d 50%, #0f3d28 100%)'
    : 'linear-gradient(180deg, #1e3a5f 0%, #134e4a 52%, #0f3d3e 100%)';

  const rows = useMemo(
    () => buildFormationRows(activeRoster?.starters || [], activeRoster?.formation || ''),
    [activeRoster]
  );

  if (!activeRoster) return null;

  return (
    <div className="apple-pitch-container">
      <div className="apple-pitch-title">{t(lang, 'startingLineup')}</div>

      {/* Segmented team/formation selector (Apple Sports style) */}
      <div className="pitch-team-toggle">
        {rosters.map((roster, idx) => {
          const sideLogo = idx === 0 ? match.home.logo : match.away.logo;
          const teamDisplay = translateTeamName(roster.teamName, lang);
          return (
            <button
              key={roster.teamId || idx}
              className={`pitch-toggle-btn ${selectedIdx === idx ? 'active' : ''}`}
              onClick={() => setSelectedIdx(idx)}
            >
              {sideLogo && (
                <img src={sideLogo} alt={teamDisplay} width={18} height={18} style={{ objectFit: 'contain' }} />
              )}
              <span className="pitch-toggle-name">{teamDisplay}</span>
              {roster.formation && <span className="pitch-toggle-form">{roster.formation}</span>}
            </button>
          );
        })}
      </div>

      {/* Vertical Football Pitch */}
      <div className="apple-pitch-board" style={{ background: pitchTint }}>
        {/* Crisp SVG pitch markings */}
        <svg
          className="pitch-markings-svg"
          viewBox="0 0 400 540"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Outer touchline */}
          <rect x="12" y="12" width="376" height="516" rx="4" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          {/* Halfway line */}
          <line x1="12" y1="270" x2="388" y2="270" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          {/* Center circle & spot */}
          <circle cx="200" cy="270" r="46" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <circle cx="200" cy="270" r="3" fill="rgba(255,255,255,0.35)" />
          {/* Top penalty box & 6-yard box */}
          <rect x="96" y="12" width="208" height="74" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <rect x="148" y="12" width="104" height="28" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <path d="M 164 86 A 42 42 0 0 0 236 86" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          {/* Bottom penalty box & 6-yard box */}
          <rect x="96" y="454" width="208" height="74" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <rect x="148" y="500" width="104" height="28" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <path d="M 164 454 A 42 42 0 0 1 236 454" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          {/* Corner arcs */}
          <path d="M 12 24 A 12 12 0 0 0 24 12" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <path d="M 376 12 A 12 12 0 0 0 388 24" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <path d="M 12 516 A 12 12 0 0 1 24 528" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          <path d="M 376 528 A 12 12 0 0 1 388 516" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
        </svg>

        {/* Formation Rows (Forwards top -> GK bottom) */}
        <div className="pitch-rows">
          {rows.map((row, rowIdx) => (
            <div key={rowIdx} className="pitch-player-row">
              {row.map((player) => {
                const displayName = translatePlayerName(player.name, lang);
                const finePos =
                  player.position && !['D', 'M', 'F'].includes(player.position.toUpperCase())
                    ? player.position
                    : getKnownPlayerPosition(player.name) ||
                      getCachedPlayerMeta(player.name)?.position ||
                      player.position;
                const posLabel = translatePosition(finePos, lang);
                const isGk = normalizePositionCode(finePos) === 'GK';
                return (
                  <button
                    type="button"
                    key={player.id || player.name}
                    className="pitch-player-node clickable"
                    onClick={() =>
                      onSelectPlayer?.({
                        id: player.id,
                        name: player.name,
                        jersey: player.jersey,
                        position: finePos,
                        headshot: player.headshot,
                        teamName: activeRoster.teamName,
                        teamLogo: activeLogo,
                      })
                    }
                  >
                    <div className="pitch-avatar-wrap">
                      <PlayerAvatar
                        id={player.id}
                        englishName={player.name}
                        displayName={displayName}
                        headshot={player.headshot}
                        jersey={player.jersey}
                        size={52}
                        accentColor={circleBg}
                        circleBg={circleBg}
                        hideJerseyBadge
                      />
                      {player.subbedOut && (
                        <span className="pitch-sub-badge out" title={t(lang, 'subOut')}>
                          <ArrowDownLeft size={11} />
                        </span>
                      )}
                    </div>
                    <div className="pitch-player-name" title={displayName}>
                      {displayName}
                    </div>
                    <div className="pitch-player-meta">
                      {isGk ? `🧤 ${posLabel}` : posLabel}
                      {player.jersey ? ` · ${player.jersey}` : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Head Coach bar */}
      {coach && (
        <div className="pitch-coach-bar">
          {coach.photo ? (
            <img src={coach.photo} alt={coach.name} className="coach-avatar-sm" loading="lazy" />
          ) : (
            <div className="coach-avatar-sm-fallback">
              <Briefcase size={15} color="#facc15" />
            </div>
          )}
          <span className="coach-role-badge">{t(lang, 'coachLabel')}</span>
          <strong style={{ fontSize: '0.88rem', color: '#ffffff' }}>
            {translateCoachName(coach.name, lang, coach.hkName, coach.jaName)}
          </strong>
          {coach.nationality && (
            <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
              · {translateNationality(coach.nationality, lang)}
            </span>
          )}
        </div>
      )}

      {/* Substitutes Bench directly below pitch */}
      <div className="pitch-bench-section">
        <div className="pitch-bench-header">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {activeLogo && <img src={activeLogo} alt="" width={16} height={16} style={{ objectFit: 'contain' }} />}
            <strong>
              {t(lang, 'substitutes')} ({activeRoster.substitutes.length})
            </strong>
          </span>
        </div>

        <div className="pitch-bench-grid">
          {activeRoster.substitutes.map((p) => {
            const displayName = translatePlayerName(p.name, lang);
            const subPos =
              getKnownPlayerPosition(p.name) ||
              getCachedPlayerMeta(p.name)?.position ||
              p.position;
            return (
              <button
                type="button"
                key={p.id || p.name}
                className="pitch-bench-item clickable"
                onClick={() =>
                  onSelectPlayer?.({
                    id: p.id,
                    name: p.name,
                    jersey: p.jersey,
                    position: subPos,
                    headshot: p.headshot,
                    teamName: activeRoster.teamName,
                    teamLogo: activeLogo,
                  })
                }
              >
                <PlayerAvatar
                  id={p.id}
                  englishName={p.name}
                  displayName={displayName}
                  headshot={p.headshot}
                  jersey={p.jersey}
                  size={34}
                  accentColor={circleBg}
                  circleBg={`${circleBg}cc`}
                />
                <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {displayName}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>{translatePosition(subPos, lang)}</span>
                    {p.subbedIn && (
                      <span style={{ color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                        <ArrowUpRight size={12} /> {t(lang, 'subIn')}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
