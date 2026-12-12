import { ExternalLink, Newspaper } from 'lucide-react';
import { getLeagueByCode } from '../data/leagues';
import { t } from '../i18n/translations';
import type { Lang, NewsArticle } from '../types/football';

interface NewsViewProps {
  articles: NewsArticle[];
  lang: Lang;
}

function formatRelativeTime(iso: string, lang: Lang): string {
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
    return '';
  }
}

export function NewsView({ articles, lang }: NewsViewProps) {
  if (!articles.length) {
    return (
      <div className="empty-state">
        <Newspaper size={26} style={{ marginBottom: 8 }} />
        <div>{t(lang, 'noMatches')}</div>
      </div>
    );
  }

  return (
    <div className="news-grid">
      {articles.map((article, idx) => {
        const league = getLeagueByCode(article.leagueCode);
        const uniqueKey = `${article.leagueCode}-${article.url || article.id}-${idx}`;
        return (
          <a
            key={uniqueKey}
            href={article.url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="news-card"
          >
            {article.image && (
              <img src={article.image} alt={article.title} className="news-img" loading="lazy" />
            )}
            <div className="news-body">
              <div className="news-meta">
                <span className="news-source">
                  {article.source}
                  {league ? ` · ${league.shortName[lang]}` : ''}
                </span>
                <span>{formatRelativeTime(article.published, lang)}</span>
              </div>
              <h3 className="news-title">{article.title}</h3>
              {article.summary && <p className="news-summary">{article.summary}</p>}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', color: 'var(--accent)', fontWeight: 600, marginTop: 4 }}>
                {t(lang, 'newsReadMore')}
                <ExternalLink size={13} />
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
}
