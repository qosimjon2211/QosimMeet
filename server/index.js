import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { customAlphabet } from 'nanoid';
import 'dotenv/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 5000;
// true => so'rov kelgan origin'ga ruxsat beriladi (dev uchun qulay)
const rawOrigin = process.env.CLIENT_ORIGIN?.trim().replace(/\/+$/, '');
const CLIENT_ORIGIN = rawOrigin || true;

const isLocalHost = (host = '') => /^(localhost|127\.0\.0\.1|\[::1\]|::1)(:\d+)?$/i.test(host);

const getPublicBaseUrl = (req) => {
  if (process.env.PUBLIC_URL?.trim()) {
    return process.env.PUBLIC_URL.trim().replace(/\/+$/, '');
  }
  if (process.env.RAILWAY_PUBLIC_DOMAIN?.trim()) {
    const domain = process.env.RAILWAY_PUBLIC_DOMAIN.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return `https://${domain}`;
  }
  const host = req?.get?.('host');
  if (host && !isLocalHost(host)) {
    return `${req.protocol}://${host}`;
  }
  return null;
};

const MAX_PARTICIPANTS = 16;

/* ------------------------------------------------------------------ */
/*  Xona kodi generatori: Google Meet uslubida -> abc-defg-hij         */
/* ------------------------------------------------------------------ */
const letter = customAlphabet('abcdefghijkmnopqrstuvwxyz', 1);
const chunk = (n) => Array.from({ length: n }, () => letter()).join('');
const makeRoomCode = () => `${chunk(3)}-${chunk(4)}-${chunk(3)}`;

/* ------------------------------------------------------------------ */
/*  Xotiradagi xonalar: roomId -> Map<socketId, user>                 */
/* ------------------------------------------------------------------ */
/** @type {Map<string, Map<string, any>>} */
const rooms = new Map();

const getRoom = (roomId) => {
  if (!rooms.has(roomId)) rooms.set(roomId, new Map());
  return rooms.get(roomId);
};

const publicUser = (u) => ({
  socketId: u.socketId,
  name: u.name,
  micOn: u.micOn,
  camOn: u.camOn,
  sharing: u.sharing,
  handRaised: u.handRaised,
  isHost: u.isHost,
  joinedAt: u.joinedAt,
});

const roomUsers = (roomId) => [...getRoom(roomId).values()].map(publicUser);

const normalizeRoomId = (value) => String(value || '').trim().toLowerCase();

/* ------------------------------------------------------------------ */
/*  Express                                                           */
/* ------------------------------------------------------------------ */
const app = express();
app.set('trust proxy', 1); // Railway / Render reverse-proxy ortida ishlaydi
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json());

/**
 * STUN — qatnashchiga "tashqi IP manzilim qanday?" deb bilish uchun.
 * TURN — STUN yetmaganda (mobil internet, qattiq NAT, korporativ Wi-Fi)
 *        trafikni relay qilib beradigan server. Busiz ba'zi do'stlar ulanmaydi.
 *
 * O'z TURN'ingizni .env orqali bersangiz shu ishlatiladi; bermasangiz
 * OpenRelay'ning bepul ommaviy TURN'i zaxira sifatida qo'shiladi.
 */
const iceServers = () => {
  const list = [
    {
      urls: [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
        'stun:stun.cloudflare.com:3478',
      ],
    },
  ];

  if (process.env.TURN_URL) {
    list.push({
      urls: process.env.TURN_URL.split(',').map((s) => s.trim()).filter(Boolean),
      username: process.env.TURN_USERNAME,
      credential: process.env.TURN_CREDENTIAL,
    });
  } else if (process.env.DISABLE_PUBLIC_TURN !== '1') {
    // Bepul ommaviy zaxira TURN (kafolat yo'q, lekin ko'p holatda qutqaradi)
    list.push({
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp',
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject',
    });
  }

  return list;
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'QosimMeet', rooms: rooms.size, uptime: process.uptime() });
});

app.get('/api/config', (req, res) => {
  res.json({ publicUrl: getPublicBaseUrl(req) });
});

// Frontend WebRTC konfiguratsiyasini shu yerdan oladi
app.get('/api/ice', (_req, res) => res.json({ iceServers: iceServers() }));

// Yangi xona kodi yaratish
app.post('/api/rooms', (_req, res) => {
  let code = makeRoomCode();
  while (rooms.has(code)) code = makeRoomCode();
  res.json({ roomId: code });
});

// Xona haqida ma'lumot — kirishdan oldin "ichida kim bor" ni ko'rsatish uchun
app.get('/api/rooms/:roomId', (req, res) => {
  const roomId = normalizeRoomId(req.params.roomId);
  const room = rooms.get(roomId);
  res.json({
    roomId,
    exists: Boolean(room && room.size),
    count: room ? room.size : 0,
    names: room ? [...room.values()].map((u) => u.name) : [],
  });
});

/* -------- Production: build qilingan React'ni ham shu server beradi -------- */
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api\/|socket\.io\/).*/, (_req, res) =>
    res.sendFile(path.join(clientDist, 'index.html')),
  );
}

/* ------------------------------------------------------------------ */
/*  Socket.IO — WebRTC signaling                                      */
/* ------------------------------------------------------------------ */
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: CLIENT_ORIGIN, methods: ['GET', 'POST'], credentials: true },
  maxHttpBufferSize: 1e6,
});

io.on('connection', (socket) => {
  socket.data.roomId = null;

  const removeFromRoom = (sid, roomId) => {
    const room = rooms.get(roomId);
    if (!room || !room.has(sid)) return;

    const user = room.get(sid);
    room.delete(sid);
    io.to(roomId).emit('user-left', { socketId: sid, name: user.name });

    if (room.size === 0) {
      rooms.delete(roomId);
      console.log(`[x] Xona yopildi: ${roomId}`);
      return;
    }

    if (user.isHost) {
      // Host chiqib ketdi -> eng oldin kirgan qatnashchi host bo'ladi
      const next = [...room.values()].sort((a, b) => a.joinedAt - b.joinedAt)[0];
      next.isHost = true;
      io.to(roomId).emit('media-state', { socketId: next.socketId, ...publicUser(next) });
    }
    console.log(`[-] ${user.name} <- ${roomId} (${room.size} kishi)`);
  };

  /* ----------------------------- JOIN ----------------------------- */
  socket.on('join-room', ({ roomId, name, micOn = true, camOn = true } = {}, ack) => {
    const id = normalizeRoomId(roomId);
    if (!id) return ack?.({ error: 'Xona kodi kiritilmadi' });

    const room = getRoom(id);
    if (room.size >= MAX_PARTICIPANTS) {
      return ack?.({ error: `Xona to'lgan (maksimum ${MAX_PARTICIPANTS} kishi)` });
    }

    const user = {
      socketId: socket.id,
      name: String(name || '').slice(0, 40).trim() || 'Mehmon',
      micOn: Boolean(micOn),
      camOn: Boolean(camOn),
      sharing: false,
      handRaised: false,
      isHost: room.size === 0,
      joinedAt: Date.now(),
    };

    // Yangi kelgan odam ichkaridagilarga offer yuboradi => glare (to'qnashuv) bo'lmaydi
    const existing = roomUsers(id);

    room.set(socket.id, user);
    socket.join(id);
    socket.data.roomId = id;

    socket.to(id).emit('user-joined', publicUser(user));
    ack?.({ ok: true, self: publicUser(user), peers: existing, iceServers: iceServers() });

    console.log(`[+] ${user.name} -> ${id} (${room.size} kishi)`);
  });

  /* -------------------------- SIGNALING --------------------------- */
  socket.on('offer', ({ to, description } = {}) => {
    if (to) io.to(to).emit('offer', { from: socket.id, description });
  });

  socket.on('answer', ({ to, description } = {}) => {
    if (to) io.to(to).emit('answer', { from: socket.id, description });
  });

  socket.on('ice-candidate', ({ to, candidate } = {}) => {
    if (to) io.to(to).emit('ice-candidate', { from: socket.id, candidate });
  });

  /* ------------------------- MEDIA HOLATI ------------------------- */
  socket.on('media-state', (patch = {}) => {
    const roomId = socket.data.roomId;
    if (!roomId) return;
    const user = getRoom(roomId).get(socket.id);
    if (!user) return;

    for (const key of ['micOn', 'camOn', 'sharing', 'handRaised']) {
      if (key in patch) user[key] = Boolean(patch[key]);
    }
    io.to(roomId).emit('media-state', { socketId: socket.id, ...publicUser(user) });
  });

  /* ------------------------------ CHAT ---------------------------- */
  socket.on('chat-message', ({ text } = {}) => {
    const roomId = socket.data.roomId;
    if (!roomId || typeof text !== 'string' || !text.trim()) return;
    const user = getRoom(roomId).get(socket.id);
    if (!user) return;

    io.to(roomId).emit('chat-message', {
      id: `${socket.id}-${Date.now()}`,
      socketId: socket.id,
      name: user.name,
      text: text.slice(0, 1000),
      at: Date.now(),
    });
  });

  socket.on('reaction', ({ emoji } = {}) => {
    const roomId = socket.data.roomId;
    if (!roomId || typeof emoji !== 'string') return;
    const user = getRoom(roomId).get(socket.id);
    if (!user) return;

    io.to(roomId).emit('reaction', {
      id: `${socket.id}-${Date.now()}-${Math.random()}`,
      socketId: socket.id,
      name: user.name,
      emoji: emoji.slice(0, 8),
    });
  });

  /* --------------- HOST: qatnashchini chiqarib yuborish ------------ */
  socket.on('kick', ({ socketId } = {}) => {
    const roomId = socket.data.roomId;
    if (!roomId || !socketId || socketId === socket.id) return;
    const me = getRoom(roomId).get(socket.id);
    if (!me?.isHost) return;

    io.to(socketId).emit('kicked', { by: me.name });
    io.sockets.sockets.get(socketId)?.leave(roomId);
    removeFromRoom(socketId, roomId);
  });

  /* ----------------------------- LEAVE ---------------------------- */
  socket.on('leave-room', () => {
    const roomId = socket.data.roomId;
    if (!roomId) return;
    socket.leave(roomId);
    removeFromRoom(socket.id, roomId);
    socket.data.roomId = null;
  });

  socket.on('disconnect', () => {
    const roomId = socket.data.roomId;
    if (roomId) removeFromRoom(socket.id, roomId);
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  const prod = fs.existsSync(clientDist);
  const publicUrl = getPublicBaseUrl();
  console.log(`\n  QosimMeet server tayyor -> ${publicUrl || `http://localhost:${PORT}`}`);
  console.log(prod
    ? '  Build topildi — to‘liq ilova shu manzildan ishlaydi.\n'
    : '  Frontend (dev) -> http://localhost:5273\n');
});
