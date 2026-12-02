import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import useMeeting from '../hooks/useMeeting.js';
import VideoTile from '../components/VideoTile.jsx';
import Controls from '../components/Controls.jsx';
import SidePanel from '../components/SidePanel.jsx';
import {
  MicIcon, MicOffIcon, CamIcon, CamOffIcon, CopyIcon, LeaveIcon,
} from '../components/Icons.jsx';

const NAME_KEY = 'qosimmeet:name';

const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  }
};

/* ====================================================================== */
/*  LOBBY — uchrashuvga kirishdan oldingi ekran                           */
/* ====================================================================== */
function Lobby({ roomId, name, setName, meeting, onJoin, roomInfo, shareUrl, onCopy, copied, showLocalhostWarning }) {
  const videoRef = useRef(null);
  const { localStream, micOn, camOn, toggleMic, toggleCam, mediaError, retryMedia } = meeting;

  useEffect(() => {
    if (videoRef.current && videoRef.current.srcObject !== localStream) {
      videoRef.current.srcObject = localStream || null;
    }
  }, [localStream]);

  const peopleText = () => {
    if (!roomInfo) return 'Xona tekshirilmoqda...';
    if (!roomInfo.count) return 'Bu uchrashuvda hali hech kim yo‘q — birinchi bo‘lasiz';
    if (roomInfo.count === 1) return `${roomInfo.names[0]} sizni kutib turibdi`;
    const rest = roomInfo.count - 2;
    return `${roomInfo.names.slice(0, 2).join(', ')}${rest > 0 ? ` va yana ${rest} kishi` : ''} ichkarida`;
  };

  return (
    <div className="lobby">
      <header className="lobby__nav">
        <div className="logo">
          <span className="logo__mark">Q</span>
          <span className="logo__text">Qosim<b>Meet</b></span>
        </div>
      </header>

      <div className="lobby__grid">
        <div className="lobby__preview">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            style={{ display: camOn && localStream ? 'block' : 'none' }}
          />
          {(!camOn || !localStream) && (
            <div className="lobby__cam-off">
              {mediaError ? 'Kamera mavjud emas' : 'Kamera o‘chirilgan'}
            </div>
          )}

          <div className="lobby__preview-controls">
            <button
              type="button"
              className={`ctrl ctrl--round ${micOn ? 'ctrl--on' : 'ctrl--off'}`}
              onClick={toggleMic}
              aria-label="Mikrofon"
            >
              {micOn ? <MicIcon /> : <MicOffIcon />}
            </button>
            <button
              type="button"
              className={`ctrl ctrl--round ${camOn ? 'ctrl--on' : 'ctrl--off'}`}
              onClick={toggleCam}
              aria-label="Kamera"
            >
              {camOn ? <CamIcon /> : <CamOffIcon />}
            </button>
          </div>
        </div>

        <div className="lobby__side">
          <h1>Qo‘shilishga tayyormisiz?</h1>
          <p className="lobby__people">{peopleText()}</p>

          <label className="input">
            <span>Ismingiz</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ismingizni kiriting"
              maxLength={40}
              onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) onJoin(); }}
            />
          </label>

          <button
            type="button"
            className="btn btn--primary btn--big"
            onClick={onJoin}
            disabled={!name.trim() || meeting.phase === 'joining'}
          >
            {meeting.phase === 'joining' ? 'Ulanmoqda...' : 'Hoziroq qo‘shilish'}
          </button>

          <div className="lobby__code">
            Uchrashuv havolasi
            <code>{shareUrl}</code>
            <button type="button" className="lobby__copy" onClick={onCopy}>
              <CopyIcon size={15} /> {copied ? 'Havola nusxalandi!' : 'Havolani nusxalash'}
            </button>
            {showLocalhostWarning && (
              <p className="lobby__warn">
                Hozir localhost manzildasiz — bu havola boshqa odamda ochilmaydi. Boshqalarni taklif qilish uchun Railway havolasidan foydalaning.
              </p>
            )}
          </div>

          {mediaError && (
            <div className="alert">
              {mediaError}
              <button type="button" onClick={() => retryMedia()}>Qayta urinish</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ====================================================================== */
/*  ROOM                                                                  */
/* ====================================================================== */
export default function Room() {
  const { roomId: rawRoomId } = useParams();
  const roomId = (rawRoomId || '').toLowerCase();
  const navigate = useNavigate();

  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) || '');
  const [panel, setPanel] = useState(null);
  const [pinned, setPinned] = useState(null);
  const [unread, setUnread] = useState(0);
  const [roomInfo, setRoomInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [publicUrl, setPublicUrl] = useState(
    () => (import.meta.env.VITE_PUBLIC_URL || '').trim().replace(/\/+$/, ''),
  );

  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((d) => { if (d?.publicUrl) setPublicUrl(d.publicUrl.replace(/\/+$/, '')); })
      .catch(() => {});
  }, []);

  const isLocalhost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
  const shareUrl = publicUrl ? `${publicUrl}/${roomId}` : window.location.href;
  const showLocalhostWarning = isLocalhost && !publicUrl;

  const meeting = useMeeting({ roomId, displayName: name.trim() || 'Mehmon' });
  const {
    phase, error, self, participants, messages, reactions, toasts,
    micOn, camOn, sharing, handRaised, speaking, devices,
    join, leave, toggleMic, toggleCam, toggleShare, toggleHand,
    sendMessage, sendReaction, kick, switchCamera, switchMic,
  } = meeting;

  useEffect(() => { if (name) localStorage.setItem(NAME_KEY, name); }, [name]);

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Lobby'da xona haqida ma'lumotni yangilab turamiz
  useEffect(() => {
    if (phase !== 'lobby') return;
    let alive = true;
    const load = () => {
      fetch(`/api/rooms/${roomId}`)
        .then((r) => r.json())
        .then((d) => { if (alive) setRoomInfo(d); })
        .catch(() => { if (alive) setRoomInfo({ count: 0, names: [] }); });
    };
    load();
    const t = setInterval(load, 4000);
    return () => { alive = false; clearInterval(t); };
  }, [phase, roomId]);

  // O'qilmagan xabarlar hisobi
  useEffect(() => {
    if (!messages.length) return;
    const last = messages[messages.length - 1];
    if (panel !== 'chat' && last.socketId !== self.socketId) setUnread((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);

  useEffect(() => { if (panel === 'chat') setUnread(0); }, [panel]);

  // Klaviatura qisqartmalari
  useEffect(() => {
    if (phase !== 'in-call') return;
    const onKey = (e) => {
      if (e.target.matches('input, textarea, select')) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'd') { e.preventDefault(); toggleMic(); }
      else if ((e.ctrlKey || e.metaKey) && key === 'e') { e.preventDefault(); toggleCam(); }
      else if (e.ctrlKey || e.metaKey) return;
      else if (key === 'm') toggleMic();
      else if (key === 'v') toggleCam();
      else if (key === 'c') setPanel((p) => (p === 'chat' ? null : 'chat'));
      else if (key === 'p') setPanel((p) => (p === 'people' ? null : 'people'));
      else if (key === 'escape') setPanel(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, toggleMic, toggleCam]);

  const everyone = useMemo(
    () => [{ ...self, isSelf: true }, ...participants],
    [self, participants],
  );

  // Ekran ulashayotgan odam avtomatik asosiy ekranga chiqadi
  const sharer = everyone.find((p) => p.sharing);
  const spotlightId = pinned || (sharer ? sharer.socketId : null);
  const spotlight = spotlightId ? everyone.find((p) => p.socketId === spotlightId) : null;
  const others = spotlight ? everyone.filter((p) => p.socketId !== spotlight.socketId) : [];

  const copyLink = async () => {
    if (await copyToClipboard(shareUrl)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleJoin = () => { if (name.trim()) join(); };
  const isSpeaking = (p) => speaking.has(p.isSelf ? 'self' : p.socketId);

  /* ----------------------------- EKRANLAR ----------------------------- */
  if (phase === 'lobby' || phase === 'joining') {
    return (
      <Lobby
        roomId={roomId}
        name={name}
        setName={setName}
        meeting={meeting}
        onJoin={handleJoin}
        roomInfo={roomInfo}
        shareUrl={shareUrl}
        onCopy={copyLink}
        copied={copied}
        showLocalhostWarning={showLocalhostWarning}
      />
    );
  }

  if (phase === 'ended' || phase === 'error') {
    return (
      <div className="ended">
        <div className="ended__icon"><LeaveIcon size={34} /></div>
        <h1>{phase === 'error' ? 'Ulanib bo‘lmadi' : 'Uchrashuvni tark etdingiz'}</h1>
        {error && <p className="ended__err">{error}</p>}
        <div className="ended__actions">
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            Qayta qo‘shilish
          </button>
          <button type="button" className="btn btn--glass" onClick={() => navigate('/')}>
            Bosh sahifaga
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="room">
      <main className="stage">
        <div className="stage__topbar">
          <div className="pill">
            <span className="pill__code">{roomId}</span>
            <button type="button" onClick={copyLink} title={copied ? 'Nusxalandi!' : 'Havolani nusxalash'}>
              <CopyIcon size={16} />
            </button>
          </div>
          <div className="pill pill--plain">
            {clock.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>

        {spotlight ? (
          <div className="stage__spotlight">
            <div className="stage__main">
              <VideoTile
                user={spotlight}
                isSelf={spotlight.isSelf}
                speaking={isSpeaking(spotlight)}
                pinned={pinned === spotlight.socketId}
                onPin={setPinned}
                canKick={self.isHost}
                onKick={kick}
              />
            </div>
            {others.length > 0 && (
              <div className="stage__strip">
                {others.map((p) => (
                  <VideoTile
                    key={p.socketId}
                    user={p}
                    isSelf={p.isSelf}
                    speaking={isSpeaking(p)}
                    onPin={setPinned}
                    compact
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className={`stage__grid stage__grid--${Math.min(everyone.length, 9)}`}>
            {everyone.map((p) => (
              <VideoTile
                key={p.socketId}
                user={p}
                isSelf={p.isSelf}
                speaking={isSpeaking(p)}
                pinned={pinned === p.socketId}
                onPin={setPinned}
                canKick={self.isHost}
                onKick={kick}
              />
            ))}
          </div>
        )}

        {/* Yolg'iz bo'lsa — havolani ulashish taklifi */}
        {participants.length === 0 && (
          <div className="invite">
            <h3>Hozircha yolg‘izsiz</h3>
            <p>Do‘stlaringizni chaqirish uchun shu havolani yuboring:</p>
            {showLocalhostWarning && (
              <p className="invite__warn">
                Diqqat: hozir localhost manzildasiz — bu havola boshqalarda ochilmaydi. Railway havolasidan foydalaning.
              </p>
            )}
            <div className="invite__link">
              <code>{shareUrl}</code>
              <button type="button" onClick={copyLink}>
                <CopyIcon size={18} /> {copied ? 'Nusxalandi!' : 'Havolani nusxalash'}
              </button>
            </div>
          </div>
        )}

        <div className="reactions">
          {reactions.map((r) => (
            <div key={r.id} className="reaction">
              <span className="reaction__emoji">{r.emoji}</span>
              <span className="reaction__name">{r.name}</span>
            </div>
          ))}
        </div>

        <div className="toasts">
          {toasts.map((t) => <div key={t.id} className="toast">{t.text}</div>)}
        </div>
      </main>

      <SidePanel
        panel={panel}
        onClose={() => setPanel(null)}
        messages={messages}
        people={everyone}
        selfId={self.socketId}
        isHost={self.isHost}
        onSend={sendMessage}
        onKick={kick}
      />

      <Controls
        micOn={micOn}
        camOn={camOn}
        sharing={sharing}
        handRaised={handRaised}
        onToggleMic={toggleMic}
        onToggleCam={toggleCam}
        onToggleShare={toggleShare}
        onToggleHand={toggleHand}
        onLeave={leave}
        onReaction={sendReaction}
        panel={panel}
        setPanel={setPanel}
        unread={unread}
        participantCount={everyone.length}
        devices={devices}
        onSwitchCamera={switchCamera}
        onSwitchMic={switchMic}
      />
    </div>
  );
}
