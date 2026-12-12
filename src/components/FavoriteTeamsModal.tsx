import { useMemo, useState } from 'react';
import { Search, Star, X } from 'lucide-react';
import { LEAGUES } from '../data/leagues';
import { translateTeamName } from '../i18n/teamNames';
import { t } from '../i18n/translations';
import type { FavoriteTeam, Lang, TeamInfo } from '../types/football';

interface FavoriteTeamsModalProps {
  teamsByLeague: Record<string, TeamInfo[]>;
  favorites: FavoriteTeam[];
  lang: Lang;
  onToggleFavorite: (team: FavoriteTeam) => void;
  onClose: () => void;
}

export function FavoriteTeamsModal({
  teamsByLeague,
  favorites,
  lang,
  onToggleFavorite,
  onClose,
}: FavoriteTeamsModalProps) {
  const [activeLeague, setActiveLeague] = useState<string>('eng.1');
  const [query, setQuery] = useState('');

  const favIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  const displayedTeams = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      // Search across all leagues, deduplicated by team id
      const seen = new Set<string>();
      const results: FavoriteTeam[] = [];
      for (const lg of LEAGUES) {
        for (const tm of teamsByLeague[lg.code] || []) {
          if (seen.has(tm.id)) continue;
          const hk = translateTeamName(tm.name, 'zh-HK').toLowerCase();
          const ja = translateTeamName(tm.name, 'ja').toLowerCase();
          const en = tm.name.toLowerCase();
          if (hk.includes(q) || ja.includes(q) || en.includes(q)) {
            seen.add(tm.id);
            results.push({
              id: tm.id,
              name: tm.name,
              logo: tm.logo,
              leagueCode: lg.code,
            });
          }
        }
      }
      return results;
    }

    return (teamsByLeague[activeLeague] || []).map((tm) => ({
      id: tm.id,
      name: tm.name,
      logo: tm.logo,
      leagueCode: activeLeague,
    }));
  }, [teamsByLeague, activeLeague, query]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Star size={18} color="#facc15" fill="#facc15" />
            <strong>
              {t(lang, 'pickFavTitle')} ({favorites.length})
            </strong>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t(lang, 'close')}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="search-box">
            <Search size={16} />
            <input
              type="search"
              className="search-input"
              placeholder={t(lang, 'searchTeamsPlaceholder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {!query.trim() && (
            <div className="league-scroll">
              {LEAGUES.map((lg) => (
                <button
                  key={lg.code}
                  className={`league-chip ${activeLeague === lg.code ? 'active' : ''}`}
                  onClick={() => setActiveLeague(lg.code)}
                >
                  <span>{lg.countryCode}</span>
                  <span>{lg.shortName[lang]}</span>
                </button>
              ))}
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
              gap: 8,
              maxHeight: 380,
              overflowY: 'auto',
              paddingRight: 2,
            }}
          >
            {displayedTeams.map((tm) => {
              const displayName = translateTeamName(tm.name, lang);
              const isFav = favIds.has(tm.id);
              return (
                <button
                  key={tm.id}
                  className={`team-select-card ${isFav ? 'active' : ''}`}
                  style={{
                    justifyContent: 'space-between',
                    borderColor: isFav ? '#facc15' : undefined,
                    background: isFav ? 'rgba(250, 204, 21, 0.12)' : undefined,
                  }}
                  onClick={() => onToggleFavorite(tm)}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    {tm.logo ? (
                      <img src={tm.logo} alt={displayName} className="team-logo" loading="lazy" />
                    ) : (
                      <span className="team-logo-placeholder">{displayName.slice(0, 2)}</span>
                    )}
                    <span
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {displayName}
                    </span>
                  </span>
                  <Star
                    size={16}
                    color={isFav ? '#facc15' : 'var(--text-muted)'}
                    fill={isFav ? '#facc15' : 'none'}
                    style={{ flexShrink: 0 }}
                  />
                </button>
              );
            })}
          </div>

          <button
            className="nav-pill active"
            style={{ justifyContent: 'center', marginTop: 4 }}
            onClick={onClose}
          >
            {t(lang, 'done')}
          </button>
        </div>
      </div>
    </div>
  );
}
