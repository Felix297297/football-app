import { useState } from 'react';

interface PlayerAvatarProps {
  id?: string;
  headshot?: string;
  jersey?: string;
  name: string;
  size?: number;
  accentColor?: string;
}

export function PlayerAvatar({
  id,
  headshot,
  jersey,
  name,
  size = 34,
  accentColor = '#34d399',
}: PlayerAvatarProps) {
  const [failed, setFailed] = useState(false);
  const src =
    headshot ||
    (id && /^\d+$/.test(id)
      ? `https://a.espncdn.com/i/headshots/soccer/players/full/${id}.png`
      : '');

  if (!src || failed) {
    return (
      <div
        className="jersey-badge"
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          color: accentColor,
          fontSize: size <= 30 ? '0.72rem' : '0.82rem',
        }}
        title={name}
      >
        {jersey || name.slice(0, 1)}
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          objectPosition: 'top center',
          background: 'var(--bg-elevated)',
          border: `1.5px solid ${accentColor}66`,
          display: 'block',
        }}
      />
      {jersey && (
        <span
          style={{
            position: 'absolute',
            right: -3,
            bottom: -3,
            minWidth: 16,
            height: 16,
            padding: '0 3px',
            borderRadius: 999,
            background: '#090d16',
            border: `1px solid ${accentColor}`,
            color: accentColor,
            fontSize: '0.6rem',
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
