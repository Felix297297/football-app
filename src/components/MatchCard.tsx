import { getLeagueByCode } from '../data/leagues';
import { translateTeamName } from '../i18n/teamNames';
import { t } from '../i18n/translations';
import type { Lang, MatchItem } from '../types/football';

interface MatchCardProps {
  match: MatchItem;
  lang: Lang;
  showLeagueTag?: boolean;
  homeRecord?: string;
  awayRecord?: string;
  onSelect: (match: MatchItem) => void;
}

function formatKickoffTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return '';
  }
}

function formatShortDate(iso: string, lang: Lang): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (sameDay) {
      return lang === 'zh-HK' ? '今日' : lang === 'ja' ? '今日' : 'Today';
    }
    const locale = lang === 'zh-HK' ? 'zh-HK' : lang === 'ja' ? 'ja-JP' : 'en-GB';
    return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(d);
  } catch {
    return '';
  }
}

export function localizeMatchStatusDetail(detail: string, state: string, lang: Lang): string {
  const raw = (detail || '').trim();
  const upper = raw.toUpperCase();

  if (state === 'in') {
    if (upper === 'HT' || upper.includes('HALFTIME')) return t(lang, 'htBadge');
    return raw || t(lang, 'liveBadge');
  }

  if (upper === 'FT' || upper === 'FULL TIME') return t(lang, 'ftBadge');
  if (upper === 'AET' || upper.includes('AFTER EXTRA')) {
    return lang === 'zh-HK' ? '完場 (加時)' : lang === 'ja' ? '終了 (延長)' : 'AET';
  }
  if (upper.includes('PEN')) {
    return lang === 'zh-HK' ? '完場 (十二碼)' : lang === 'ja' ? '終了 (PK)' : 'FT (Pens)';
  }
  if (upper.includes('POSTPONED')) {
    return lang === 'zh-HK' ? '已延期' : lang === 'ja' ? '延期' : 'Postponed';
  }
  if (upper.includes('CANCEL') || upper.includes('ABANDON')) {
    return lang === 'zh-HK' ? '已取消' : lang === 'ja' ? '中止' : 'Cancelled';
  }

  if (state === 'post') return t(lang, 'ftBadge');
  return raw;
}

export function MatchCard({
  match,
  lang,
  showLeagueTag = false,
  homeRecord,
  awayRecord,
  onSelect,
}: MatchCardProps) {
  const league = getLeagueByCode(match.leagueCode);
  const isLive = match.status.state === 'in';
  const isFinished = match.status.state === 'post' || match.status.completed;
  const isSpecialPre =
    match.status.state === 'pre' &&
    /postponed|cancel|abandon/i.test(match.status.detail || '');

  const homeName = translateTeamName(match.home.name, lang);
  const awayName = translateTeamName(match.away.name, lang);

  const homeScore = match.home.score ?? 0;
  const awayScore = match.away.score ?? 0;
  const homeDimmed = isFinished && homeScore < awayScore;
  const awayDimmed = isFinished && awayScore < homeScore;

  return (
    <article
      className="apple-match-card"
      onClick={() => onSelect(match)}
      role="button"
      tabIndex={0}
    >
      {showLeagueTag && league && (
        <div className="apple-match-league-pill">
          <span>{league.countryCode}</span>
          <span>{league.shortName[lang]}</span>
        </div>
      )}

      <div className="apple-match-row">
        {/* Home Team */}
        <div className="apple-team-col">
          {match.home.logo ? (
            <img src={match.home.logo} alt={homeName} className="apple-team-crest" loading="lazy" />
          ) : (
            <div className="apple-team-crest-fallback">{homeName.slice(0, 2)}</div>
          )}
          <span className="apple-team-label" title={homeName}>
            {homeName}
          </span>
        </div>

        {/* Center Scoreboard / Kick-off + Records */}
        <div className="apple-center-col">
          {isLive || isFinished ? (
            <>
              <span className={`apple-big-score ${homeDimmed ? 'dimmed' : ''}`}>
                {homeScore}
              </span>

              <div className="apple-status-stack">
                {isLive ? (
                  <span className="badge-live">
                    <span className="dot-red" />
                    {localizeMatchStatusDetail(
                      match.status.clock || match.status.detail,
                      'in',
                      lang
                    )}
                  </span>
                ) : (
                  <span className="apple-ft-label">
                    {localizeMatchStatusDetail(match.status.detail, 'post', lang)}
                  </span>
                )}
                <span className="apple-date-sub">{formatShortDate(match.date, lang)}</span>
              </div>

              <span className={`apple-big-score ${awayDimmed ? 'dimmed' : ''}`}>
                {awayScore}
              </span>
            </>
          ) : (
            <>
              <span className="apple-wdl-record">{homeRecord || ''}</span>

              <div className="apple-status-stack">
                <span className="apple-kickoff-time">
                  {isSpecialPre
                    ? localizeMatchStatusDetail(match.status.detail, 'pre', lang)
                    : formatKickoffTime(match.date)}
                </span>
                <span className="apple-date-sub">{formatShortDate(match.date, lang)}</span>
              </div>

              <span className="apple-wdl-record">{awayRecord || ''}</span>
            </>
          )}
        </div>

        {/* Away Team */}
        <div className="apple-team-col">
          {match.away.logo ? (
            <img src={match.away.logo} alt={awayName} className="apple-team-crest" loading="lazy" />
          ) : (
            <div className="apple-team-crest-fallback">{awayName.slice(0, 2)}</div>
          )}
          <span className="apple-team-label" title={awayName}>
            {awayName}
          </span>
        </div>
      </div>
    </article>
  );
}
