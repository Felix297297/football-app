import { useState } from 'react';
import { Settings, X } from 'lucide-react';
import { t } from '../i18n/translations';
import type { ApiSettings, Lang } from '../types/football';

interface SettingsModalProps {
  settings: ApiSettings;
  lang: Lang;
  onSave: (next: ApiSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, lang, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<ApiSettings>(settings);
  const [saved, setSaved] = useState(false);

  function handleSave() {
    onSave(draft);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 600);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={18} color="#10b981" />
            <strong>{t(lang, 'settingsTitle')}</strong>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            {t(lang, 'settingsDesc')}
          </p>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              {t(lang, 'settingsInterval')}
            </span>
            <select
              className="search-input"
              style={{ paddingLeft: 12 }}
              value={draft.autoRefreshSeconds}
              onChange={(e) => setDraft({ ...draft, autoRefreshSeconds: Number(e.target.value) })}
            >
              <option value={30}>30s</option>
              <option value={60}>60s</option>
              <option value={180}>3 min</option>
              <option value={0}>Manual</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              {t(lang, 'settingsProvider')}
            </span>
            <select
              className="search-input"
              style={{ paddingLeft: 12 }}
              value={draft.provider}
              onChange={(e) =>
                setDraft({ ...draft, provider: e.target.value as ApiSettings['provider'] })
              }
            >
              <option value="espn-free">Free Public Feed + GitHub Actions (No Key)</option>
              <option value="api-football">API-Football (Custom Key Ready)</option>
              <option value="football-data">Football-Data.org (Custom Key Ready)</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              {t(lang, 'settingsApiKey')}
            </span>
            <input
              type="password"
              className="search-input"
              style={{ paddingLeft: 12 }}
              placeholder="Optional API Key..."
              value={draft.apiKey}
              onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
            />
          </label>

          <button
            className="nav-pill active"
            style={{ justifyContent: 'center', marginTop: 6 }}
            onClick={handleSave}
          >
            {saved ? t(lang, 'settingsSaved') : t(lang, 'settingsSave')}
          </button>
        </div>
      </div>
    </div>
  );
}
