import { useEffect, useRef, useState } from 'react';
import {
  MicIcon, MicOffIcon, CamIcon, CamOffIcon, ScreenIcon, ScreenOffIcon,
  HandIcon, ChatIcon, PeopleIcon, EndCallIcon, EmojiIcon, SettingsIcon,
} from './Icons.jsx';

const EMOJIS = ['👍', '👏', '❤️', '😂', '😮', '🎉', '🙌', '🔥'];

/**
 * tone: 'on' (gradient) | 'off' (qizil) | 'plain' | 'leave'
 */
const Ctrl = ({ tone = 'plain', round = true, label, onClick, children, badge = 0, extraClass = '' }) => (
  <button
    type="button"
    className={[
      'ctrl',
      round ? 'ctrl--round' : '',
      tone === 'on' ? 'ctrl--on' : '',
      tone === 'off' ? 'ctrl--off' : '',
      tone === 'leave' ? 'ctrl--leave' : '',
      tone === 'active' ? 'ctrl--active' : '',
      extraClass,
    ].filter(Boolean).join(' ')}
    onClick={onClick}
    title={label}
    aria-label={label}
  >
    {children}
    {badge > 0 && <span className="ctrl__badge">{badge > 9 ? '9+' : badge}</span>}
  </button>
);

export default function Controls({
  micOn, camOn, sharing, handRaised,
  onToggleMic, onToggleCam, onToggleShare, onToggleHand,
  onLeave, onReaction,
  panel, setPanel, unread, participantCount,
  devices, onSwitchCamera, onSwitchMic,
}) {
  const [open, setOpen] = useState(null); // 'emoji' | 'settings' | null
  const dockRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (!dockRef.current?.contains(e.target)) setOpen(null);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const togglePanel = (name) => setPanel(panel === name ? null : name);

  return (
    <div className="dock" ref={dockRef}>
      <Ctrl
        tone={micOn ? 'on' : 'off'}
        label={micOn ? 'Mikrofonni o‘chirish (M)' : 'Mikrofonni yoqish (M)'}
        onClick={onToggleMic}
      >
        {micOn ? <MicIcon /> : <MicOffIcon />}
      </Ctrl>

      <Ctrl
        tone={camOn ? 'on' : 'off'}
        label={camOn ? 'Kamerani o‘chirish (V)' : 'Kamerani yoqish (V)'}
        onClick={onToggleCam}
      >
        {camOn ? <CamIcon /> : <CamOffIcon />}
      </Ctrl>

      <div className="dock__sep" />

      <Ctrl
        tone={sharing ? 'active' : 'plain'}
        label={sharing ? 'Ekran ulashishni to‘xtatish' : 'Ekranni ulashish'}
        onClick={onToggleShare}
      >
        {sharing ? <ScreenOffIcon /> : <ScreenIcon />}
      </Ctrl>

      <Ctrl
        tone={handRaised ? 'active' : 'plain'}
        label="Qo‘l ko‘tarish"
        onClick={onToggleHand}
      >
        <HandIcon />
      </Ctrl>

      <div className="ctrl-wrap">
        <Ctrl
          tone={open === 'emoji' ? 'active' : 'plain'}
          label="Reaksiya yuborish"
          onClick={() => setOpen(open === 'emoji' ? null : 'emoji')}
        >
          <EmojiIcon />
        </Ctrl>
        {open === 'emoji' && (
          <div className="popover popover--emoji">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                className="emoji-btn"
                onClick={() => { onReaction(e); setOpen(null); }}
              >
                {e}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="ctrl-wrap">
        <Ctrl
          tone={open === 'settings' ? 'active' : 'plain'}
          label="Qurilma sozlamalari"
          onClick={() => setOpen(open === 'settings' ? null : 'settings')}
        >
          <SettingsIcon />
        </Ctrl>
        {open === 'settings' && (
          <div className="popover popover--settings">
            <label className="field">
              <span>Kamera</span>
              <select onChange={(e) => onSwitchCamera(e.target.value)} defaultValue="">
                <option value="" disabled>Tanlang</option>
                {devices.cameras.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>{d.label || `Kamera ${i + 1}`}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Mikrofon</span>
              <select onChange={(e) => onSwitchMic(e.target.value)} defaultValue="">
                <option value="" disabled>Tanlang</option>
                {devices.mics.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>{d.label || `Mikrofon ${i + 1}`}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      <div className="dock__sep" />

      <Ctrl
        tone={panel === 'people' ? 'active' : 'plain'}
        round={false}
        label="Qatnashchilar (P)"
        onClick={() => togglePanel('people')}
      >
        <PeopleIcon />
        <span className="ctrl__count">{participantCount}</span>
      </Ctrl>

      <Ctrl
        tone={panel === 'chat' ? 'active' : 'plain'}
        label="Chat (C)"
        onClick={() => togglePanel('chat')}
        badge={panel === 'chat' ? 0 : unread}
      >
        <ChatIcon />
      </Ctrl>

      <div className="dock__sep" />

      <Ctrl tone="leave" round={false} label="Uchrashuvni tark etish" onClick={onLeave}>
        <EndCallIcon />
      </Ctrl>
    </div>
  );
}
