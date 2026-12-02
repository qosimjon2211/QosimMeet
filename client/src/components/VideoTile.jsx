import { useEffect, useRef } from 'react';
import { MicOffIcon, PinIcon, ScreenIcon, MoreIcon } from './Icons.jsx';

/* Yangi dizaynga mos gradientli avatarlar */
const COLORS = [
  'linear-gradient(135deg, #8b5cff, #22d3ee)',
  'linear-gradient(135deg, #ff5c9d, #ffc24b)',
  'linear-gradient(135deg, #7dffb2, #22d3ee)',
  'linear-gradient(135deg, #ffc24b, #ff5c9d)',
  'linear-gradient(135deg, #22d3ee, #8b5cff)',
  'linear-gradient(135deg, #ff7a5c, #ffc24b)',
  'linear-gradient(135deg, #a78bfa, #7dffb2)',
];

export const avatarColor = (name = '') => {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return COLORS[sum % COLORS.length];
};

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || '?';

export default function VideoTile({
  user,
  isSelf = false,
  speaking = false,
  pinned = false,
  onPin,
  onKick,
  canKick = false,
  compact = false,
}) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);

  // Video elementi DOIM muted — ovoz alohida <audio> orqali chiqadi.
  // Shunday qilinmasa, kamera o'chganda (display:none) ovoz ham yo'qolib qolishi mumkin.
  useEffect(() => {
    for (const el of [videoRef.current, audioRef.current]) {
      if (!el) continue;
      if (el.srcObject !== user.stream) el.srcObject = user.stream || null;
      if (user.stream) el.play?.().catch(() => {});
    }
  }, [user.stream]);

  const showVideo = Boolean(user.stream) && (user.camOn || user.sharing);
  const connecting = !isSelf && !user.stream && user.connection !== 'connected';

  return (
    <div className={`tile ${speaking ? 'tile--speaking' : ''} ${compact ? 'tile--compact' : ''}`}>
      <video
        ref={videoRef}
        className="tile__video"
        autoPlay
        playsInline
        muted
        style={{
          display: showVideo ? 'block' : 'none',
          transform: isSelf && !user.sharing ? 'scaleX(-1)' : 'none',
          objectFit: user.sharing ? 'contain' : 'cover',
        }}
      />

      {/* Masofadagi qatnashchining ovozi (o'zimizni eshitmaymiz — aks-sado bo'lmasligi uchun) */}
      {!isSelf && <audio ref={audioRef} autoPlay playsInline />}

      {!showVideo && (
        <div className="tile__avatar-wrap">
          <div className="tile__avatar" style={{ background: avatarColor(user.name) }}>
            {initials(user.name)}
          </div>
          {connecting && <div className="tile__connecting">Ulanmoqda...</div>}
        </div>
      )}

      {user.handRaised && <div className="tile__hand">✋</div>}

      <div className="tile__footer">
        <span className="tile__name">
          {user.name}
          {isSelf && <small> (siz)</small>}
          {user.isHost && <small> • tashkilotchi</small>}
        </span>
        {user.sharing && <ScreenIcon size={16} className="tile__badge-icon" />}
        {!user.micOn && (
          <span className="tile__muted">
            <MicOffIcon size={16} />
          </span>
        )}
      </div>

      {speaking && user.micOn && <div className="tile__ring" />}

      {!compact && (
        <div className="tile__actions">
          <button
            type="button"
            className={`tile__action ${pinned ? 'is-active' : ''}`}
            title={pinned ? 'Pindan chiqarish' : 'Ekranga qadab qo‘yish'}
            onClick={() => onPin?.(pinned ? null : user.socketId)}
          >
            <PinIcon size={18} />
          </button>
          {canKick && !isSelf && (
            <button
              type="button"
              className="tile__action tile__action--danger"
              title="Uchrashuvdan chiqarish"
              onClick={() => onKick?.(user.socketId)}
            >
              <MoreIcon size={18} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
