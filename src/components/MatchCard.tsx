import { ChevronRight, MapPin } from 'lucide-react';
import { getLeagueByCode } from '../data/leagues';
import { translateTeamName } from '../i18n/teamNames';
import { t } from '../i18n/translations';
import type { Lang, MatchItem } from '../types/football';

interface MatchCardProps {
  match: MatchItem;
  lang: Lang;
  onSelect: (match: MatchItem) => void;
}

function formatMatchDateTime(iso: string, lang: Lang): string {
  try {
    const d = new Date(iso);
    const locale = lang === 'zh-HK' ? 'zh-HK' : lang === 'ja' ? 'ja-JP' : 'en-GB';
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    return iso;
  }
}

export function MatchCard({ match, lang, onSelect }: MatchCardProps) {
  const league = getLeagueByCode(match.leagueCode);
  const isLive = match.status.state === 'in';
  const isFinished = match.status.state === 'post' || match.status.completed;

  const homeName = translateTeamName(match.home.name, lang);
  const awayName = translateTeamName(match.away.name, lang);

  return (
    <article className="match-card" onClick={() => onSelect(match)} role="button" tabIndex={0}>
      <div className="match-card-top">
        <span>
          {league?.countryCode} {league?.shortName[lang] || match.leagueCode} ·{' '}
          {formatMatchDateTime(match.date, lang)}
        </span>
        {isLive ? (
          <span className="badge-live">
            <span className="dot-red" />
            {match.status.clock || t(lang, 'liveBadge')}
          </span>
        ) : isFinished ? (
          <span className="badge-status">{match.status.detail || t(lang, 'ftBadge')}</span>
        ) : (
          <span className="badge-status">{t(lang, 'scheduledBadge')}</span>
        )}
      </div>

      <div className="match-teams">
        <div className="team-row">
          <div className="team-id">
            {match.home.logo ? (
              <img src={match.home.logo} alt={homeName} className="team-logo" loading="lazy" />
            ) : (
              <span className="team-logo-placeholder">{homeName.slice(0, 2)}</span>
            )}
            <span className={`team-name ${match.home.winner ? 'winner' : ''}`}>{homeName}</span>
          </div>
          <span className="team-score">
            {isLive || isFinished ? (match.home.score ?? 0) : '-'}
          </span>
        </div>

        <div className="team-row">
          <div className="team-id">
            {match.away.logo ? (
              <img src={match.away.logo} alt={awayName} className="team-logo" loading="lazy" />
            ) : (
              <span className="team-logo-placeholder">{awayName.slice(0, 2)}</span>
            )}
            <span className={`team-name ${match.away.winner ? 'winner' : ''}`}>{awayName}</span>
          </div>
          <span className="team-score">
            {isLive || isFinished ? (match.away.score ?? 0) : '-'}
          </span>
        </div>
      </div>

      <div className="match-card-footer">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '58%' }}>
          {match.venue && (
            <>
              <MapPin size={13} />
              {match.venue}
            </>
          )}
        </span>
        <span className="lineup-cta">
          {t(lang, 'viewLineup')}
          <ChevronRight size={14} />
        </span>
      </div>
    </article>
  );
}
