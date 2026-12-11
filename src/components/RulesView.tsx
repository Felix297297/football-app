import { LEAGUES } from '../data/leagues';
import { t } from '../i18n/translations';
import type { Lang } from '../types/football';

interface RulesViewProps {
  selectedLeague: string;
  lang: Lang;
}

export function RulesView({ selectedLeague, lang }: RulesViewProps) {
  const list = selectedLeague === 'all' ? LEAGUES : LEAGUES.filter((l) => l.code === selectedLeague);

  return (
    <div className="rules-grid">
      {list.map((league) => {
        const rule = league.rules[lang];
        return (
          <article key={league.code} className="rule-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h2 style={{ fontSize: '1.08rem', fontWeight: 800 }}>
                {league.countryCode} {league.name[lang]}
              </h2>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: `${league.accent}26`,
                  color: '#f8fafc',
                  border: `1px solid ${league.accent}66`,
                }}
              >
                {league.shortName[lang]}
              </span>
            </div>

            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {rule.format}
            </p>

            <div className="rule-stats-row">
              <div className="rule-stat-box">
                <div className="rule-stat-label">{t(lang, 'rulesTeams')}</div>
                <div className="rule-stat-val">{rule.teamsCount}</div>
              </div>
              <div className="rule-stat-box">
                <div className="rule-stat-label">{t(lang, 'rulesMatchdays')}</div>
                <div className="rule-stat-val">{rule.matchdays}</div>
              </div>
              <div className="rule-stat-box">
                <div className="rule-stat-label">{t(lang, 'rulesPoints')}</div>
                <div className="rule-stat-val">{rule.pointsSystem}</div>
              </div>
              <div className="rule-stat-box">
                <div className="rule-stat-label">{t(lang, 'rulesSeason')}</div>
                <div className="rule-stat-val">{rule.seasonWindow}</div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700, marginBottom: 6 }}>
                {t(lang, 'rulesZones')}
              </div>
              <div className="zone-list">
                {rule.qualificationZones.map((z) => (
                  <div key={z.label} className="zone-item">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 9, height: 9, borderRadius: '50%', background: z.color }} />
                      {z.label}
                    </span>
                    <strong style={{ color: 'var(--text-secondary)' }}>{z.spots}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700, marginBottom: 4 }}>
                {t(lang, 'rulesTiebreakers')}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {rule.tiebreakers.map((tb, i) => `${i + 1}. ${tb}`).join('  →  ')}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
