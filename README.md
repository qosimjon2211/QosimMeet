# QosimMeet

Video uchrashuvlar ilovasi — **React + WebRTC + Socket.IO**.
Kamera, mikrofon, ekran ulashish, chat, reaksiyalar, qo'l ko'tarish — hammasi ishlaydi.

Video va ovoz **to'g'ridan-to'g'ri qatnashchilar orasida** (P2P mesh) uzatiladi —
server faqat tanishtiruv (signaling) bilan shug'ullanadi, media trafik undan o'tmaydi.

---

## ⚠️ Nega do'stlarim `localhost` ga kira olmaydi?

`localhost` — bu **sizning kompyuteringiz**. Do'stingiz brauzeriga `localhost:5273`
yozsa, u o'z kompyuteriga murojaat qiladi, siznikiga emas. Shuning uchun hech qachon
ishlamaydi — bu xato emas, shunday bo'lishi kerak.

Do'stlaringiz qo'shilishi uchun ilova **internetda ochiq manzilda** turishi kerak:

| Holat | Manzil | Kim kira oladi |
|---|---|---|
| `npm run dev` | `http://localhost:5273` | faqat siz |
| Bir Wi-Fi'da | `http://192.168.x.x:5273` | uydagi qurilmalar (kamera ishlamaydi — HTTPS yo'q) |
| **Railway'ga deploy** | `https://....up.railway.app` | **dunyodagi hamma** ✅ |

Kamera va mikrofon brauzer qoidasiga ko'ra faqat `localhost` yoki **HTTPS** da
ishlaydi. Railway HTTPS'ni bepul beradi — shuning uchun to'g'ri yo'l shu.

---

## 🚂 Railway'ga joylash (5 daqiqa)

Loyiha Railway uchun to'liq tayyorlangan: `railway.json` va `Dockerfile` bor,
server build qilingan frontend'ni ham o'zi tarqatadi — ya'ni **bitta servis yetarli**.

### 1-usul: GitHub orqali (tavsiya etiladi)

```bash
# 1. Loyihani GitHub'ga yuklang
git init
git add .
git commit -m "QosimMeet"
git branch -M main
git remote add origin https://github.com/FOYDALANUVCHI/qosimmeet.git
git push -u origin main
```

2. [railway.com](https://railway.com) → **New Project** → **Deploy from GitHub repo**
3. Repo'ni tanlang. Railway `railway.json` va `Dockerfile` orqali avtomatik build/start qiladi.
4. **Settings → Networking → Generate Domain** ni bosing.
5. Tamom. `https://qosimmeet-production.up.railway.app` kabi havola olasiz.

### 2-usul: Railway CLI orqali

```bash
npm i -g @railway/cli
railway login
railway init
railway up
railway domain      # ochiq havola yaratadi
```

### Muhim nuqtalar

- **`PORT` ni qo'lda yozmang** — Railway o'zi beradi, server `process.env.PORT` dan oladi.
- Boshqa o'zgaruvchi shart emas: TURN zaxirasi kodga kiritilgan (pastda batafsil).
- Healthcheck `/api/health` ga sozlangan — Railway deploy sog'lom bo'lgandan keyin
  trafikni yo'naltiradi.
- WebSocket Railway'da avtomatik ishlaydi, qo'shimcha sozlash kerak emas.

### Do'stlarni chaqirish

Deploy bo'lgandan keyin: havolani ochasiz → ism yozasiz → **Uchrashuv boshlash** →
yuqoridagi **xona kodi yonidagi nusxalash tugmasi** bilan havolani oling →
do'stlaringizga yuborasiz. Ular havolani bosadi, ism yozadi, **Hoziroq qo'shilish** —
tamom. Ro'yxatdan o'tish, dastur o'rnatish shart emas, telefonda ham ishlaydi.

---

## 🖥 Lokalda ishga tushirish

```bash
npm run install:all   # paketlar (bir marta)
npm run dev           # server + frontend birga
```

- Ilova: **http://localhost:5273**
- API/signaling: http://localhost:5000

> Port 5273 tanlangan, chunki 5173 ko'pincha boshqa Vite loyihalari bilan
> to'qnashadi. `strictPort: true` qo'yilgan — port band bo'lsa server jim
> qolmasdan xato beradi.

O'zingiz sinab ko'rish uchun havolani **ikkinchi brauzer oynasida** (yoki
inkognitoda) oching — o'zingiz bilan o'zingiz gaplashasiz.

Production rejimini lokalda sinash (Railway aynan shunday ishlaydi):

```bash
npm run build
npm start             # hammasi http://localhost:5000 da
```

---

## 🌐 TURN server — do'stlar ulanmasa

Ba'zi tarmoqlar (mobil internet, qattiq NAT, korporativ Wi-Fi) ortidagi
foydalanuvchilar faqat STUN bilan ulanmaydi — trafikni uzatib beradigan **TURN**
kerak bo'ladi.

Kodga bepul ommaviy TURN (OpenRelay) zaxira sifatida kiritilgan, shuning uchun
ko'p holatda hech narsa qilish shart emas. Lekin u kafolatlangan servis emas —
jiddiy ishlatish uchun o'zingizning TURN'ingizni ulang:

```env
TURN_URL=turn:sizning-server:3478
TURN_USERNAME=foydalanuvchi
TURN_CREDENTIAL=parol
```

Railway'da bu qiymatlarni **Variables** bo'limiga qo'shasiz. Server ularni
`/api/ice` orqali frontend'ga avtomatik uzatadi. Ommaviy TURN'ni butunlay
o'chirish uchun: `DISABLE_PUBLIC_TURN=1`.

---

## ✨ Imkoniyatlar

| Imkoniyat | Holat |
|---|---|
| HD video (720p) va shovqin bosuvchi ovoz | ✅ |
| Mikrofon / kamerani yoqish-o'chirish | ✅ |
| Ekranni ulashish (avtomatik asosiy ekranga chiqadi) | ✅ |
| Real vaqtda chat | ✅ |
| Emoji reaksiyalar (ekranda uchib chiqadi) | ✅ |
| Qo'l ko'tarish | ✅ |
| Kim gapirayotganini ko'rsatish (nurli gradient halqa) | ✅ |
| Qatnashchini "pin" qilish | ✅ |
| Kirishdan oldingi ko'rish ekrani (lobby) | ✅ |
| Kamera/mikrofon qurilmasini almashtirish | ✅ |
| Tashkilotchi (host) — qatnashchini chiqarib yuborish | ✅ |
| Host ketsa — host avtomatik boshqasiga o'tadi | ✅ |
| Aloqa uzilsa — avtomatik qayta ulanish | ✅ |
| Telefon/planshetda ishlaydi | ✅ |
| Bir xonada 16 kishigacha | ✅ |

### Klaviatura qisqartmalari

| Tugma | Vazifa |
|---|---|
| `M` yoki `Ctrl+D` | Mikrofon |
| `V` yoki `Ctrl+E` | Kamera |
| `C` | Chat |
| `P` | Qatnashchilar |
| `Esc` | Panelni yopish |

---

## 🎨 Dizayn

"Aurora Glass" uslubi — Google Meet ko'chirmasi emas:

- Siyohrang kosmos fon ustida sekin suzuvchi binafsha/moviy/pushti nur dog'lari
- Shisha (glassmorphism) panellar: xiralashtirilgan fon, nozik yorug' chegaralar
- Pastda **suzuvchi dock** — ekranga yopishgan panel emas, mustaqil kapsula
- Yoqilgan tugmalar gradient bilan to'ladi va atrofiga nur tashlaydi
- Gapirayotgan odam gradient halqa bilan ajralib turadi
- Shriftlar: sarlavhalar uchun *Space Grotesk*, matn uchun *Inter*
- `prefers-reduced-motion` hurmat qilinadi — animatsiya o'chiriladi

---

## 📁 Loyiha tuzilishi

```
QosimMeet/
├── Dockerfile              # Multi-stage Docker build (Railway uchun)
├── .dockerignore
├── railway.json            # Railway build/start/healthcheck
├── package.json            # dev / build / start skriptlari
├── server/
│   ├── index.js            # Express + Socket.IO signaling + statik frontend
│   └── .env.example
└── client/
    ├── vite.config.js      # port 5273 + /api va /socket.io proxy
    └── src/
        ├── socket.js            # Socket.IO mijozi
        ├── App.jsx              # marshrutlar + aurora fon
        ├── styles.css           # butun dizayn
        ├── hooks/
        │   └── useMeeting.js    # YADRO: WebRTC mesh, media, signaling
        ├── pages/
        │   ├── Home.jsx         # bosh sahifa
        │   └── Room.jsx         # lobby + uchrashuv
        └── components/
            ├── VideoTile.jsx    # qatnashchi oynasi
            ├── Controls.jsx     # suzuvchi dock
            ├── SidePanel.jsx    # chat + qatnashchilar
            └── Icons.jsx        # SVG ikonkalar
```

---

## 🔧 Qanday ishlaydi

**Mesh topologiya:** har bir qatnashchi qolgan har biri bilan alohida
`RTCPeerConnection` quradi. 4 kishi bo'lsa — har kimda 3 ta ulanish.

**Signaling tartibi:**

```
1. Mijoz  ->  join-room           ->  Server
2. Server ->  { peers: [...] }    ->  Mijoz     (ichkarida kim borligi)
3. Mijoz  ->  offer (har biriga)  ->  Server -> Peer
4. Peer   ->  answer              ->  Server -> Mijoz
5. Ikki tomon  <->  ice-candidate                (yo'l topish)
6. To'g'ridan-to'g'ri shifrlangan media oqimi boshlanadi
```

**Nega "yangi kelgan odam offer yuboradi"?** Agar ikki tomon bir vaqtda offer
yuborsa, *glare* (to'qnashuv) bo'lib ulanish buziladi. Bu qoida muammoni butunlay
yo'q qiladi.

**Ekran ulashish** `sender.replaceTrack()` orqali — qayta kelishuv kerak emas,
shuning uchun bir zumda almashadi.

**Kim gapirayotgani** — `AudioContext` + `AnalyserNode` bilan har 180 ms da
ovoz balandligi o'lchanadi.

---

## ✅ Tekshirilgan

- `npm run build` — xatosiz (68 modul)
- **19 ta signaling testi** (3 ta rost socket mijozi bilan): xonaga kirish, host
  tayinlash, offer/answer/ICE uzatish, media holati, chat, reaksiya, kick
  huquqlari, host migratsiyasi, bo'sh xonani tozalash
- **Rost P2P ulanish** (`node-datachannel` bilan ikki haqiqiy WebRTC peer):
  `connecting -> connected`, so'ng P2P kanal orqali ma'lumot yetib bordi
- **Brauzer bilan rost media ulanishi**: brauzerning answer SDP'si (Opus + VP8/H264
  + DTLS fingerprint), DTLS/ICE `connected`, va 5 sekundda **260 audio + 192 video
  RTP paketi** qabul qilindi — ya'ni kamera va mikrofon rostdan uzatiladi
- Production rejimi (`npm start`): bitta origin'dan `/`, SPA marshrutlari,
  `/assets/*`, `/socket.io/`, `/api/health` — hammasi HTTP 200

---

## 📜 Litsenziya

MIT.
