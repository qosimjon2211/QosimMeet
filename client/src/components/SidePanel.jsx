import { useEffect, useRef, useState } from 'react';
import { CloseIcon, SendIcon, MicOffIcon, MicIcon, CamOffIcon, CamIcon } from './Icons.jsx';
import { avatarColor, initials } from './VideoTile.jsx';

const time = (ts) =>
  new Date(ts).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

/* ------------------------------- CHAT ------------------------------- */
function Chat({ messages, selfId, onSend }) {
  const [text, setText] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <>
      <div className="panel__body">
        {messages.length === 0 && (
          <p className="panel__empty">
            Bu yerdagi xabarlarni uchrashuvdagilarning hammasi ko‘radi.
            Uchrashuv tugagach xabarlar saqlanmaydi.
          </p>
        )}
        {messages.map((m) => {
          const mine = m.socketId === selfId;
          return (
            <div key={m.id} className={`msg ${mine ? 'msg--mine' : ''}`}>
              <div className="msg__head">
                <span className="msg__name">{mine ? 'Siz' : m.name}</span>
                <span className="msg__time">{time(m.at)}</span>
              </div>
              <div className="msg__text">{m.text}</div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form className="panel__composer" onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Xabar yuborish..."
          maxLength={1000}
        />
        <button type="submit" disabled={!text.trim()} aria-label="Yuborish">
          <SendIcon size={20} />
        </button>
      </form>
    </>
  );
}

/* ---------------------------- QATNASHCHILAR -------------------------- */
function People({ people, selfId, isHost, onKick }) {
  return (
    <div className="panel__body">
      {people.map((p) => (
        <div key={p.socketId} className="person">
          <div className="person__avatar" style={{ background: avatarColor(p.name) }}>
            {initials(p.name)}
          </div>
          <div className="person__meta">
            <span className="person__name">
              {p.name}{p.socketId === selfId ? ' (siz)' : ''}
            </span>
            {p.isHost && <span className="person__role">Tashkilotchi</span>}
          </div>
          <div className="person__icons">
            {p.camOn ? <CamIcon size={18} /> : <CamOffIcon size={18} className="is-off" />}
            {p.micOn ? <MicIcon size={18} /> : <MicOffIcon size={18} className="is-off" />}
            {isHost && p.socketId !== selfId && (
              <button type="button" className="person__kick" onClick={() => onKick(p.socketId)}>
                Chiqarish
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ WRAPPER ------------------------------ */
export default function SidePanel({
  panel, onClose, messages, people, selfId, isHost, onSend, onKick,
}) {
  if (!panel) return null;

  return (
    <aside className="panel">
      <header className="panel__head">
        <h2>{panel === 'chat' ? 'Uchrashuvdagi chat' : `Qatnashchilar (${people.length})`}</h2>
        <button type="button" onClick={onClose} aria-label="Yopish">
          <CloseIcon size={20} />
        </button>
      </header>

      {panel === 'chat' ? (
        <Chat messages={messages} selfId={selfId} onSend={onSend} />
      ) : (
        <People people={people} selfId={selfId} isHost={isHost} onKick={onKick} />
      )}
    </aside>
  );
}
