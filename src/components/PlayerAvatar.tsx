import { useEffect, useState } from 'react';
import {
  enrichPlayer,
  getCachedPlayerMeta,
  subscribePlayerMeta,
} from '../services/playerEnrichment';

interface PlayerAvatarProps {
  id?: string;
  englishName: string;
  displayName: string;
  headshot?: string;
  jersey?: string;
  size?: number;
  accentColor?: string;
  circleBg?: string;
  hideJerseyBadge?: boolean;
}

export function PlayerAvatar({
  id,
  englishName,
  displayName,
  headshot,
  jersey,
  size = 38,
  accentColor = '#34d399',
  circleBg,
  hideJerseyBadge = false,
}: PlayerAvatarProps) {
  const [enrichedPhoto, setEnrichedPhoto] = useState<string | undefined>(
    () => headshot || getCachedPlayerMeta(englishName)?.photo
  );
  const [enrichedFailed, setEnrichedFailed] = useState(false);
  const [espnFailed, setEspnFailed] = useState(false);

  useEffect(() => {
    setEnrichedFailed(false);
    setEspnFailed(false);

    const syncFromCache = () => {
      const latest = headshot || getCachedPlayerMeta(englishName)?.photo;
      setEnrichedPhoto((prev) => {
        if (latest && latest !== prev) {
          setEnrichedFailed(false);
          return latest;
        }
        return prev;
      });
    };

    syncFromCache();
    const unsub = subscribePlayerMeta(syncFromCache);

    if (!headshot && !getCachedPlayerMeta(englishName)?.photo) {
      enrichPlayer(englishName).catch(() => {});
    }

    return () => {
      unsub();
    };
  }, [englishName, headshot]);

  const primarySrc = !enrichedFailed ? enrichedPhoto : undefined;
  const espnFallbackSrc =
    !primarySrc && !espnFailed && id && /^\d+$/.test(id)
      ? `https://a.espncdn.com/i/headshots/soccer/players/full/${id}.png`
      : undefined;

  const activeSrc = primarySrc || espnFallbackSrc;

  if (!activeSrc) {
    return (
      <div
        className="jersey-badge"
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: circleBg || 'var(--bg-elevated)',
          border: `1.5px solid ${accentColor}`,
          color: circleBg ? '#090d16' : accentColor,
          fontSize: size <= 32 ? '0.75rem' : '0.88rem',
          fontWeight: 800,
        }}
        title={displayName}
      >
        {jersey || displayName.slice(0, 1)}
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          overflow: 'hidden',
          background: circleBg || 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
          border: `2px solid ${circleBg ? 'rgba(255,255,255,0.28)' : `${accentColor}66`}`,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.35)',
        }}
      >
        <img
          key={activeSrc}
          src={activeSrc}
          alt={displayName}
          loading="lazy"
          onError={() => {
            if (activeSrc === primarySrc) {
              setEnrichedFailed(true);
            } else {
              setEspnFailed(true);
            }
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'top center',
            display: 'block',
          }}
        />
      </div>

      {!hideJerseyBadge && jersey && (
        <span
          style={{
            position: 'absolute',
            right: -3,
            bottom: -3,
            minWidth: 17,
            height: 17,
            padding: '0 3px',
            borderRadius: 999,
            background: '#090d16',
            border: `1.5px solid ${accentColor}`,
            color: accentColor,
            fontSize: '0.62rem',
            fontWeight: 800,
            display: 'grid',
            placeItems: 'center',
            lineHeight: 1,
          }}
        >
          {jersey}
        </span>
      )}
    </div>
  );
}
