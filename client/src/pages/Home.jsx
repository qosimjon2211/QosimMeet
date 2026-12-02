import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CamIcon, ScreenIcon, ChatIcon, PeopleIcon, ShieldIcon } from '../components/Icons.jsx';

const NAME_KEY = 'qosimmeet:name';

const SHOWCASE = [
  { cls: 'a', letter: 'Q' },
  { cls: 'b', letter: 'A' },
  { cls: 'c', letter: 'D' },
  { cls: 'd', letter: 'S' },
];

export default function Home() {
  const navigate = useNavigate();
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) || '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (name) localStorage.setItem(NAME_KEY, name);
  }, [name]);

  const requireName = () => {
    if (name.trim()) return true;
    setErr('Avval ismingizni kiriting');
    return false;
  };

  const createMeeting = async () => {
    if (!requireName()) return;
    setBusy(true);
    setErr('');
    try {
      const res = await fetch('/api/rooms', { method: 'POST' });
      const { roomId } = await res.json();
      navigate(`/${roomId}`);
    } catch {
      setErr('Serverga ulanib bo‘lmadi. Server ishga tushganini tekshiring.');
    } finally {
      setBusy(false);
    }
  };

  const joinMeeting = (e) => {
    e.preventDefault();
    if (!requireName()) return;
    // Havola ham, kod ham qabul qilinadi
    const clean = code.trim().toLowerCase().replace(/\s+/g, '').split('/').filter(Boolean).pop();
    if (!clean) { setErr('Uchrashuv kodini kiriting'); return; }
    navigate(`/${clean}`);
  };

  return (
    <div className="home">
      <header className="home__nav">
        <div className="logo">
          <span className="logo__mark">Q</span>
          <span className="logo__text">Qosim<b>Meet</b></span>
        </div>
        <span className="tag">
          <span className="tag__dot" />
          Server ishlayapti
        </span>
      </header>

      <main className="home__main">
        <section>
          <span className="home__eyebrow">
            <ShieldIcon size={14} />
            P2P • uchdan-uchiga shifrlangan • ro‘yxatdan o‘tish shart emas
          </span>

          <h1>
            Suhbat uchun<br />
            <em>eshik ochib</em> qo‘ying
          </h1>

          <p className="home__lead">
            Bitta havola — va do‘stlaringiz brauzerdan to‘g‘ridan-to‘g‘ri siz bilan
            gaplashadi. Video server orqali emas, qurilmadan qurilmaga uzatiladi.
          </p>

          <div className="card home__card">
            <label className="input">
              <span>Ismingiz</span>
              <input
                value={name}
                onChange={(e) => { setName(e.target.value); setErr(''); }}
                placeholder="Masalan: Qosim"
                maxLength={40}
                onKeyDown={(e) => { if (e.key === 'Enter') createMeeting(); }}
              />
            </label>

            <div className="home__actions">
              <button type="button" className="btn btn--primary btn--big" onClick={createMeeting} disabled={busy}>
                <CamIcon size={20} />
                {busy ? 'Xona yaratilmoqda...' : 'Uchrashuv boshlash'}
              </button>

              <div className="divider">yoki</div>

              <form className="home__join" onSubmit={joinMeeting}>
                <input
                  className="field-input"
                  value={code}
                  onChange={(e) => { setCode(e.target.value); setErr(''); }}
                  placeholder="Kod yoki havola"
                />
                <button type="submit" className="btn btn--glass" disabled={!code.trim()}>
                  Qo‘shilish
                </button>
              </form>
            </div>

            {err && <p className="home__err">{err}</p>}
          </div>

          <ul className="home__features">
            <li><CamIcon size={17} /> HD video, shovqinsiz ovoz</li>
            <li><ScreenIcon size={17} /> Ekran ulashish</li>
            <li><ChatIcon size={17} /> Chat va reaksiyalar</li>
            <li><PeopleIcon size={17} /> 16 kishigacha</li>
          </ul>
        </section>

        <section className="showcase">
          <div className="showcase__stage">
            {SHOWCASE.map(({ cls, letter }) => (
              <div key={cls} className={`sc-tile sc-tile--${cls}`}>
                <div className="sc-tile__face">{letter}</div>
                <div className="sc-tile__bar"><i /></div>
              </div>
            ))}
          </div>
          <p className="showcase__caption">
            Havolani yuboring — ular bir bosishda ichkarida bo‘ladi
          </p>
        </section>
      </main>

      <footer className="home__foot">
        QosimMeet — WebRTC asosida. Media oqimi qatnashchilar orasida to‘g‘ridan-to‘g‘ri ketadi.
      </footer>
    </div>
  );
}
