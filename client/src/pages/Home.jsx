import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CamIcon, ScreenIcon, ChatIcon, PeopleIcon } from '../components/Icons.jsx';

const NAME_KEY = 'qosimmeet:name';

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
    if (!name.trim()) {
      setErr('Avval ismingizni kiriting');
      return false;
    }
    return true;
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
    const clean = code.trim().toLowerCase().replace(/\s+/g, '');
    if (!clean) {
      setErr('Uchrashuv kodini kiriting');
      return;
    }
    navigate(`/${clean}`);
  };

  return (
    <div className="home">
      <header className="home__nav">
        <div className="logo">
          <span className="logo__mark">Q</span>
          <span className="logo__text">QosimMeet</span>
        </div>
        <span className="home__nav-right">Video uchrashuvlar — bepul va cheklovsiz</span>
      </header>

      <main className="home__main">
        <section className="home__hero">
          <h1>Video uchrashuvlar — endi hammaga qulay</h1>
          <p className="home__lead">
            QosimMeet bilan do‘stlaringiz va jamoangiz bilan xavfsiz, sifatli video
            aloqada bo‘ling. Hech qanday ro‘yxatdan o‘tish shart emas — kodni ulashing, tamom.
          </p>

          <div className="home__form">
            <label className="input">
              <span>Ismingiz</span>
              <input
                value={name}
                onChange={(e) => { setName(e.target.value); setErr(''); }}
                placeholder="Masalan: Qosim"
                maxLength={40}
              />
            </label>

            <div className="home__actions">
              <button type="button" className="btn btn--primary" onClick={createMeeting} disabled={busy}>
                <CamIcon size={20} />
                {busy ? 'Yaratilmoqda...' : 'Yangi uchrashuv'}
              </button>

              <form className="home__join" onSubmit={joinMeeting}>
                <input
                  value={code}
                  onChange={(e) => { setCode(e.target.value); setErr(''); }}
                  placeholder="Kod yoki havolani kiriting"
                />
                <button type="submit" className="btn btn--ghost" disabled={!code.trim()}>
                  Qo‘shilish
                </button>
              </form>
            </div>

            {err && <p className="home__err">{err}</p>}
          </div>

          <ul className="home__features">
            <li><CamIcon size={18} /> HD video va shovqinsiz ovoz</li>
            <li><ScreenIcon size={18} /> Ekranni ulashish</li>
            <li><ChatIcon size={18} /> Real vaqtda chat va reaksiyalar</li>
            <li><PeopleIcon size={18} /> 16 kishigacha bir xonada</li>
          </ul>
        </section>

        <section className="home__art">
          <div className="art">
            <div className="art__tile art__tile--1">Q</div>
            <div className="art__tile art__tile--2">A</div>
            <div className="art__tile art__tile--3">D</div>
            <div className="art__tile art__tile--4">S</div>
          </div>
          <p className="home__art-caption">
            Do‘stlaringizga faqat havolani yuboring — ular brauzerdan bir bosishda qo‘shiladi.
          </p>
        </section>
      </main>

      <footer className="home__foot">
        QosimMeet • WebRTC asosida ishlaydi — video trafik to‘g‘ridan-to‘g‘ri qatnashchilar orasida
      </footer>
    </div>
  );
}
