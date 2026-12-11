import { useEffect, useState } from 'react';
import { enrichPlayer, getCachedPlayerMeta } from '../services/playerEnrichment';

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
  onPositionFound?: (pos: string) => void;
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
  onPositionFound,
}: PlayerAvatarProps) {
  const cached = getCachedPlayerMeta(englishName);
  const [resolvedPhoto, setResolvedPhoto] = useState<string | undefined>(
    headshot || cached?.photo
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    const localCached = getCachedPlayerMeta(englishName);
    if (headshot) {
      setResolvedPhoto(headshot);
      if (localCached?.position && onPositionFound) {
        onPositionFound(localCached.position);
      }
      return;
    }
    if (localCached?.photo) {
      setResolvedPhoto(localCached.photo);
      if (localCached.position && onPositionFound) {
        onPositionFound(localCached.position);
      }
      return;
    }

    let mounted = true;
    enrichPlayer(englishName).then((meta) => {
      if (!mounted) return;
      if (meta.photo) setResolvedPhoto(meta.photo);
      if (meta.position && onPositionFound) onPositionFound(meta.position);
    });
    return () => {
      mounted = false;
    };
  }, [englishName, headshot]);

  const fallbackEspn =
    !resolvedPhoto && id && /^\d+$/.test(id)
      ? `https://a.espncdn.com/i/headshots/soccer/players/full/${id}.png`
      : undefined;

  const src = resolvedPhoto || fallbackEspn;

  if (!src || failed) {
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
          src={src}
          alt={displayName}
          loading="lazy"
          onError={() => {
            if (resolvedPhoto && src === resolvedPhoto) {
              setResolvedPhoto(undefined);
            } else {
              setFailed(true);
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
