import { useEffect, useRef, useState } from 'react';
import {
  MicIcon, MicOffIcon, CamIcon, CamOffIcon, ScreenIcon, ScreenOffIcon,
  HandIcon, ChatIcon, PeopleIcon, EndCallIcon, EmojiIcon, SettingsIcon,
} from './Icons.jsx';

const EMOJIS = ['👍', '👏', '❤️', '😂', '😮', '🎉', '🙌', '🔥'];

const ControlButton = ({ active, danger, round, label, onClick, children, badge }) => (
  <button
    type="button"
    className={[
      'ctrl',
      active ? 'ctrl--active' : '',
      danger ? 'ctrl--danger' : '',
      round ? 'ctrl--round' : '',
    ].join(' ')}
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
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const wrapRef = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (!wrapRef.current?.contains(e.target)) {
        setEmojiOpen(false);
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const togglePanel = (name) => setPanel(panel === name ? null : name);

  return (
    <footer className="controls" ref={wrapRef}>
      <div className="controls__left">
        <span className="controls__clock">
          {clock.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}
        </span>
        <span className="controls__sep">|</span>
        <span className="controls__brand">QosimMeet</span>
      </div>

      <div className="controls__center">
        <ControlButton round danger={!micOn} active={micOn} label={micOn ? 'Mikrofonni o‘chirish (M)' : 'Mikrofonni yoqish (M)'} onClick={onToggleMic}>
          {micOn ? <MicIcon /> : <MicOffIcon />}
        </ControlButton>

        <ControlButton round danger={!camOn} active={camOn} label={camOn ? 'Kamerani o‘chirish (V)' : 'Kamerani yoqish (V)'} onClick={onToggleCam}>
          {camOn ? <CamIcon /> : <CamOffIcon />}
        </ControlButton>

        <ControlButton round active={sharing} label={sharing ? 'Ekran ulashishni to‘xtatish' : 'Ekranni ulashish'} onClick={onToggleShare}>
          {sharing ? <ScreenOffIcon /> : <ScreenIcon />}
        </ControlButton>

        <ControlButton round active={handRaised} label="Qo‘l ko‘tarish" onClick={onToggleHand}>
          <HandIcon />
        </ControlButton>

        <div className="ctrl-wrap">
          <ControlButton round label="Reaksiya" onClick={() => { setEmojiOpen((v) => !v); setSettingsOpen(false); }}>
            <EmojiIcon />
          </ControlButton>
          {emojiOpen && (
            <div className="popover popover--emoji">
              {EMOJIS.map((e) => (
                <button key={e} type="button" className="emoji-btn" onClick={() => { onReaction(e); setEmojiOpen(false); }}>
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ctrl-wrap">
          <ControlButton round label="Sozlamalar" onClick={() => { setSettingsOpen((v) => !v); setEmojiOpen(false); }}>
            <SettingsIcon />
          </ControlButton>
          {settingsOpen && (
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

        <ControlButton round danger label="Uchrashuvni tark etish" onClick={onLeave}>
          <EndCallIcon />
        </ControlButton>
      </div>

      <div className="controls__right">
        <ControlButton active={panel === 'people'} label="Qatnashchilar" onClick={() => togglePanel('people')} badge={0}>
          <PeopleIcon />
          <span className="ctrl__count">{participantCount}</span>
        </ControlButton>
        <ControlButton active={panel === 'chat'} label="Chat" onClick={() => togglePanel('chat')} badge={panel === 'chat' ? 0 : unread}>
          <ChatIcon />
        </ControlButton>
      </div>
    </footer>
  );
}
