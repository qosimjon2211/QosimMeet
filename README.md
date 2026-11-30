# 🎥 QosimMeet

Google Meet'ning to'liq ishlaydigan klonі — **React + WebRTC + Socket.IO**.
Kamera, mikrofon, ekran ulashish, chat, reaksiyalar, qo'l ko'tarish — hammasi ishlaydi.

Video va ovoz **to'g'ridan-to'g'ri qatnashchilar orasida** (P2P mesh) uzatiladi —
server faqat ulanishni tanishtiradi (signaling), video trafik server orqali o'tmaydi.

---

## 🚀 Ishga tushirish (3 qadam)

```bash
# 1. Paketlarni o'rnatish (bir marta)
npm run install:all

# 2. Loyihani ishga tushirish (server + frontend birga)
npm run dev

# 3. Brauzerda ochish
#    http://localhost:5273
```

Tayyor! Bitta oynada "Yangi uchrashuv" ni bosing, havolani nusxalab
**ikkinchi brauzer oynasida** (yoki inkognitoda) oching — o'zingiz bilan o'zingiz
test qilib ko'rasiz.

> ⚠️ Kamera/mikrofon faqat `localhost` yoki **HTTPS** da ishlaydi — bu brauzer
> xavfsizlik qoidasi. Shuning uchun do'stlaringiz bilan ishlatish uchun pastdagi
> "Internetga chiqarish" bo'limiga qarang.

---

## 🌍 Do'stlar bilan ishlatish (internetga chiqarish)

### Variant A — Tezkor test (ngrok, 1 daqiqa)

```bash
npm run build          # frontend'ni build qilish
npm start              # server http://localhost:5000 da hammasini beradi
npx ngrok http 5000    # HTTPS havola beradi
```

ngrok bergan `https://....ngrok-free.app` havolasini do'stlaringizga yuboring.

### Variant B — Doimiy hosting (Render / Railway — bepul)

1. Loyihani GitHub'ga yuklang.
2. Render.com → **New Web Service** → repo'ni tanlang.
3. Sozlamalar:
   - **Build Command:** `npm run install:all && npm run build`
   - **Start Command:** `npm start`
4. Deploy. Tamom — HTTPS havola avtomatik beriladi.

### TURN server (muhim!)

Ba'zi internet provayderlar (mobil internet, qattiq NAT, korporativ Wi-Fi) ortidagi
foydalanuvchilar faqat STUN bilan ulanmasligi mumkin. Shunday holatda **TURN** kerak.

Bepul TURN olish: [metered.ca/tools/openrelay](https://www.metered.ca/tools/openrelay/)
Keyin `server/.env` fayliga yozing:

```env
TURN_URL=turn:standard.relay.metered.ca:80
TURN_USERNAME=sizning_username
TURN_CREDENTIAL=sizning_parol
```

Server bu ma'lumotni `/api/ice` orqali frontend'ga avtomatik uzatadi.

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
| Kim gapirayotganini ko'rsatish (ko'k halqa) | ✅ |
| Qatnashchini "pin" qilish | ✅ |
| Kirishdan oldingi ko'rish ekrani (lobby) | ✅ |
| Kamera/mikrofon qurilmasini almashtirish | ✅ |
| Tashkilotchi (host) — qatnashchini chiqarib yuborish | ✅ |
| Host ketsa — host avtomatik boshqasiga o'tadi | ✅ |
| Aloqa uzilsa — avtomatik qayta ulanish | ✅ |
| Telefon/planshetda ishlaydi (responsive) | ✅ |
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

## 📁 Loyiha tuzilishi

```
QosimMeet/
├── package.json            # ildiz skriptlar (dev / build / start)
├── server/
│   ├── index.js            # Express + Socket.IO signaling server
│   └── .env.example        # PORT, TURN sozlamalari
└── client/
    ├── vite.config.js      # /api va /socket.io proxy
    └── src/
        ├── socket.js            # Socket.IO mijozi
        ├── App.jsx              # marshrutlar: / va /:roomId
        ├── styles.css           # butun dizayn
        ├── hooks/
        │   └── useMeeting.js    # 🧠 YADRO: WebRTC mesh, media, signaling
        ├── pages/
        │   ├── Home.jsx         # bosh sahifa (uchrashuv yaratish/qo'shilish)
        │   └── Room.jsx         # lobby + uchrashuv ekrani
        └── components/
            ├── VideoTile.jsx    # bitta qatnashchi oynasi
            ├── Controls.jsx     # pastdagi boshqaruv paneli
            ├── SidePanel.jsx    # chat + qatnashchilar paneli
            └── Icons.jsx        # SVG ikonkalar
```

---

## 🔧 Qanday ishlaydi (texnik qism)

**Mesh topologiya:** har bir qatnashchi qolgan har biri bilan alohida
`RTCPeerConnection` quradi. 4 kishi bo'lsa — har kimda 3 ta ulanish.

**Signaling tartibi** (`server/index.js` + `useMeeting.js`):

```
1. Mijoz  →  join-room           →  Server
2. Server →  { peers: [...] }    →  Mijoz        (ichkarida kim borligi)
3. Mijoz  →  offer (har biriga)  →  Server → Peer
4. Peer   →  answer              →  Server → Mijoz
5. Ikki tomon  ↔  ice-candidate  ↔              (yo'l topish)
6. 🎉 To'g'ridan-to'g'ri media oqimi boshlanadi
```

**Nega "yangi kelgan odam offer yuboradi"?** Agar ikki tomon bir vaqtda offer
yuborsa, *glare* (to'qnashuv) bo'ladi va ulanish buziladi. Bu qoida muammoni
butunlay yo'q qiladi.

**Ekran ulashish** `sender.replaceTrack()` orqali qilinadi — qayta kelishuv
(renegotiation) kerak emas, shuning uchun bir zumda almashadi.

**Kim gapirayotgani** — `AudioContext` + `AnalyserNode` bilan har 180 ms da
ovoz balandligi o'lchanadi.

---

## ✅ Tekshirilgan

- `npm run build` — xatosiz build (68 modul)
- Signaling serverning 19 ta avtomatik testi: xonaga kirish, host tayinlash,
  offer/answer/ICE uzatish, media holati, chat, reaksiya, kick huquqlari,
  host migratsiyasi, bo'sh xonani tozalash — **hammasi o'tdi**

---

## 📜 Litsenziya

MIT — xohlaganingizcha foydalaning.
