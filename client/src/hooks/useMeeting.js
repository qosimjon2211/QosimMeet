import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import socket from '../socket.js';

/**
 * QosimMeet yadrosi.
 *
 * Mesh (to'liq bog'langan) WebRTC: har bir qatnashchi qolgan har bir qatnashchi
 * bilan to'g'ridan-to'g'ri RTCPeerConnection quradi. Server faqat signaling
 * (offer / answer / ICE) bilan shug'ullanadi — video trafik server orqali o'tmaydi.
 *
 * Glare (ikki tomon bir vaqtda offer yuborishi) muammosi bo'lmasligi uchun
 * qoida: xonaga YANGI kirgan odam ichkaridagilarga offer yuboradi, ichkaridagilar
 * faqat javob (answer) qaytaradi.
 */

const FALLBACK_ICE = [{ urls: ['stun:stun.l.google.com:19302'] }];

const VIDEO_CONSTRAINTS = {
  width: { ideal: 1280 },
  height: { ideal: 720 },
  frameRate: { ideal: 30 },
  facingMode: 'user',
};

const AUDIO_CONSTRAINTS = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

export default function useMeeting({ roomId, displayName }) {
  /* ------------------------------- holat ------------------------------- */
  const [phase, setPhase] = useState('lobby'); // lobby | joining | in-call | ended | error
  const [error, setError] = useState('');
  const [mediaError, setMediaError] = useState('');

  const [localStream, setLocalStream] = useState(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);

  const [selfId, setSelfId] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [participants, setParticipants] = useState([]); // remote qatnashchilar
  const [messages, setMessages] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [speakingIds, setSpeakingIds] = useState([]);
  const [devices, setDevices] = useState({ cameras: [], mics: [], speakers: [] });

  /* -------------------------------- ref'lar ---------------------------- */
  const pcsRef = useRef(new Map()); // socketId -> RTCPeerConnection
  const pendingIceRef = useRef(new Map()); // socketId -> RTCIceCandidate[]
  const localStreamRef = useRef(null);
  const cameraTrackRef = useRef(null); // ekran ulashishdan keyin kameraga qaytish uchun
  const screenStreamRef = useRef(null);
  const iceServersRef = useRef(FALLBACK_ICE);
  const joinedRef = useRef(false);
  const nameRef = useRef(displayName);

  nameRef.current = displayName;

  /* ------------------------------ yordamchi ---------------------------- */
  const pushToast = useCallback((text) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  const patchParticipant = useCallback((socketId, patch) => {
    setParticipants((prev) =>
      prev.map((p) => (p.socketId === socketId ? { ...p, ...patch } : p)),
    );
  }, []);

  /* --------------------------- 1. LOKAL MEDIA -------------------------- */
  const startLocalMedia = useCallback(async (opts = {}) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: opts.videoDeviceId
          ? { ...VIDEO_CONSTRAINTS, deviceId: { exact: opts.videoDeviceId } }
          : VIDEO_CONSTRAINTS,
        audio: opts.audioDeviceId
          ? { ...AUDIO_CONSTRAINTS, deviceId: { exact: opts.audioDeviceId } }
          : AUDIO_CONSTRAINTS,
      });

      localStreamRef.current = stream;
      cameraTrackRef.current = stream.getVideoTracks()[0] || null;
      setLocalStream(stream);
      setMediaError('');

      // Boshlang'ich mic/cam holatini qo'llash
      stream.getAudioTracks().forEach((t) => (t.enabled = micOn));
      stream.getVideoTracks().forEach((t) => (t.enabled = camOn));
      return stream;
    } catch (err) {
      console.error('getUserMedia xatosi:', err);
      let msg = 'Kamera/mikrofonga ulanib bo‘lmadi.';
      if (err.name === 'NotAllowedError') {
        msg = 'Brauzerda kamera va mikrofonga ruxsat berilmadi. Manzil satridagi 🔒 belgisi orqali ruxsat bering.';
      } else if (err.name === 'NotFoundError') {
        msg = 'Kamera yoki mikrofon topilmadi. Qurilma ulanganini tekshiring.';
      } else if (err.name === 'NotReadableError') {
        msg = 'Kamera boshqa dastur tomonidan ishlatilmoqda (Zoom, Skype, Camera...). Uni yopib qayta urinib ko‘ring.';
      }
      setMediaError(msg);
      throw err;
    }
  }, [micOn, camOn]);

  // Lobby ochilganda media so'raladi
  useEffect(() => {
    let cancelled = false;
    startLocalMedia().catch(() => {});

    (async () => {
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        if (cancelled) return;
        setDevices({
          cameras: list.filter((d) => d.kind === 'videoinput'),
          mics: list.filter((d) => d.kind === 'audioinput'),
          speakers: list.filter((d) => d.kind === 'audiooutput'),
        });
      } catch { /* ignore */ }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* --------------------- 2. ICE konfiguratsiyasi ----------------------- */
  useEffect(() => {
    fetch('/api/ice')
      .then((r) => r.json())
      .then((d) => { if (d?.iceServers?.length) iceServersRef.current = d.iceServers; })
      .catch(() => {});
  }, []);

  /* ------------------------- 3. PEER CONNECTION ------------------------ */
  const closePeer = useCallback((socketId) => {
    const pc = pcsRef.current.get(socketId);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      try { pc.close(); } catch { /* ignore */ }
      pcsRef.current.delete(socketId);
    }
    pendingIceRef.current.delete(socketId);
  }, []);

  const createPeer = useCallback((socketId) => {
    const existing = pcsRef.current.get(socketId);
    if (existing) return existing;

    const pc = new RTCPeerConnection({
      iceServers: iceServersRef.current,
      iceCandidatePoolSize: 4,
    });

    // Lokal track'larni qo'shamiz
    const stream = localStreamRef.current;
    if (stream) stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.onicecandidate = (e) => {
      if (e.candidate) socket.emit('ice-candidate', { to: socketId, candidate: e.candidate });
    };

    pc.ontrack = (e) => {
      const [remoteStream] = e.streams;
      if (remoteStream) patchParticipant(socketId, { stream: remoteStream });
    };

    pc.onconnectionstatechange = () => {
      patchParticipant(socketId, { connection: pc.connectionState });
      if (pc.connectionState === 'failed') {
        // Qayta urinish: ICE'ni restart qilamiz
        try { pc.restartIce(); } catch { /* ignore */ }
      }
    };

    pcsRef.current.set(socketId, pc);
    return pc;
  }, [patchParticipant]);

  const flushPendingIce = useCallback(async (socketId, pc) => {
    const queue = pendingIceRef.current.get(socketId);
    if (!queue?.length) return;
    for (const candidate of queue) {
      try { await pc.addIceCandidate(candidate); } catch (e) { console.warn('ICE qo‘shilmadi', e); }
    }
    pendingIceRef.current.delete(socketId);
  }, []);

  /* --------------------------- 4. SIGNALING ---------------------------- */
  useEffect(() => {
    const onUserJoined = (user) => {
      setParticipants((prev) =>
        prev.some((p) => p.socketId === user.socketId) ? prev : [...prev, { ...user, stream: null }],
      );
      pushToast(`${user.name} uchrashuvga qo‘shildi`);
      // Offer'ni YANGI kelgan odam yuboradi — biz faqat kutamiz.
    };

    const onUserLeft = ({ socketId, name }) => {
      closePeer(socketId);
      setParticipants((prev) => prev.filter((p) => p.socketId !== socketId));
      if (name) pushToast(`${name} uchrashuvni tark etdi`);
    };

    const onOffer = async ({ from, description }) => {
      try {
        const pc = createPeer(from);
        await pc.setRemoteDescription(new RTCSessionDescription(description));
        await flushPendingIce(from, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('answer', { to: from, description: pc.localDescription });
      } catch (e) {
        console.error('offer ishlovida xato', e);
      }
    };

    const onAnswer = async ({ from, description }) => {
      try {
        const pc = pcsRef.current.get(from);
        if (!pc || pc.signalingState === 'stable') return;
        await pc.setRemoteDescription(new RTCSessionDescription(description));
        await flushPendingIce(from, pc);
      } catch (e) {
        console.error('answer ishlovida xato', e);
      }
    };

    const onIce = async ({ from, candidate }) => {
      const pc = pcsRef.current.get(from);
      const ice = new RTCIceCandidate(candidate);
      if (pc?.remoteDescription?.type) {
        try { await pc.addIceCandidate(ice); } catch (e) { console.warn('ICE xato', e); }
      } else {
        const queue = pendingIceRef.current.get(from) || [];
        queue.push(ice);
        pendingIceRef.current.set(from, queue);
      }
    };

    const onMediaState = (state) => {
      if (state.socketId === socket.id) {
        setIsHost(Boolean(state.isHost));
        return;
      }
      patchParticipant(state.socketId, state);
    };

    const onChat = (msg) => setMessages((prev) => [...prev, msg]);

    const onReaction = (r) => {
      setReactions((prev) => [...prev, r]);
      setTimeout(() => setReactions((prev) => prev.filter((x) => x.id !== r.id)), 4000);
    };

    const onKicked = ({ by }) => {
      setError(`Siz uchrashuvdan chiqarildingiz (${by}).`);
      setPhase('ended');
    };

    const onDisconnect = () => {
      if (joinedRef.current) pushToast('Aloqa uzildi, qayta ulanmoqda...');
    };

    const onReconnect = () => {
      if (!joinedRef.current) return;
      // Qayta ulanishda butun mesh'ni tiklaymiz
      pcsRef.current.forEach((_pc, id) => closePeer(id));
      setParticipants([]);
      doJoin();
    };

    socket.on('user-joined', onUserJoined);
    socket.on('user-left', onUserLeft);
    socket.on('offer', onOffer);
    socket.on('answer', onAnswer);
    socket.on('ice-candidate', onIce);
    socket.on('media-state', onMediaState);
    socket.on('chat-message', onChat);
    socket.on('reaction', onReaction);
    socket.on('kicked', onKicked);
    socket.on('disconnect', onDisconnect);
    socket.io.on('reconnect', onReconnect);

    return () => {
      socket.off('user-joined', onUserJoined);
      socket.off('user-left', onUserLeft);
      socket.off('offer', onOffer);
      socket.off('answer', onAnswer);
      socket.off('ice-candidate', onIce);
      socket.off('media-state', onMediaState);
      socket.off('chat-message', onChat);
      socket.off('reaction', onReaction);
      socket.off('kicked', onKicked);
      socket.off('disconnect', onDisconnect);
      socket.io.off('reconnect', onReconnect);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createPeer, closePeer, flushPendingIce, patchParticipant, pushToast]);

  /* ----------------------------- 5. QO'SHILISH ------------------------- */
  const doJoin = useCallback(() => {
    socket.emit(
      'join-room',
      { roomId, name: nameRef.current, micOn, camOn },
      async (res) => {
        if (!res || res.error) {
          setError(res?.error || 'Xonaga ulanib bo‘lmadi');
          setPhase('error');
          return;
        }

        if (res.iceServers?.length) iceServersRef.current = res.iceServers;
        setSelfId(res.self.socketId);
        setIsHost(res.self.isHost);
        setParticipants(res.peers.map((p) => ({ ...p, stream: null })));
        joinedRef.current = true;
        setPhase('in-call');

        // Ichkaridagilarning har biriga offer yuboramiz
        for (const peer of res.peers) {
          try {
            const pc = createPeer(peer.socketId);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit('offer', { to: peer.socketId, description: pc.localDescription });
          } catch (e) {
            console.error('offer yaratilmadi', e);
          }
        }
      },
    );
  }, [roomId, micOn, camOn, createPeer]);

  const join = useCallback(async () => {
    setPhase('joining');
    setError('');
    try {
      if (!localStreamRef.current) await startLocalMedia();
    } catch {
      // Media bo'lmasa ham faqat tomoshabin sifatida kirishga ruxsat beramiz
    }
    if (!socket.connected) socket.connect();
    if (socket.connected) doJoin();
    else socket.once('connect', doJoin);
  }, [doJoin, startLocalMedia]);

  /* ------------------------------ 6. CHIQISH --------------------------- */
  const cleanup = useCallback(() => {
    joinedRef.current = false;
    pcsRef.current.forEach((_pc, id) => closePeer(id));
    pcsRef.current.clear();
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setParticipants([]);
  }, [closePeer]);

  const leave = useCallback(() => {
    socket.emit('leave-room');
    cleanup();
    socket.disconnect();
    setPhase('ended');
  }, [cleanup]);

  // Oyna yopilganda tozalash
  useEffect(() => {
    const onUnload = () => { socket.emit('leave-room'); };
    window.addEventListener('pagehide', onUnload);
    return () => {
      window.removeEventListener('pagehide', onUnload);
      cleanup();
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* --------------------------- 7. BOSHQARUVLAR ------------------------- */
  const toggleMic = useCallback(() => {
    const next = !micOn;
    localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = next));
    setMicOn(next);
    if (joinedRef.current) socket.emit('media-state', { micOn: next });
  }, [micOn]);

  const toggleCam = useCallback(() => {
    const next = !camOn;
    if (!sharing) {
      localStreamRef.current?.getVideoTracks().forEach((t) => (t.enabled = next));
    } else if (cameraTrackRef.current) {
      cameraTrackRef.current.enabled = next;
    }
    setCamOn(next);
    if (joinedRef.current) socket.emit('media-state', { camOn: next });
  }, [camOn, sharing]);

  const replaceVideoTrackEverywhere = useCallback(async (track) => {
    const tasks = [];
    pcsRef.current.forEach((pc) => {
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) tasks.push(sender.replaceTrack(track));
    });
    await Promise.all(tasks);
  }, []);

  const stopShare = useCallback(async () => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;

    const camTrack = cameraTrackRef.current;
    if (camTrack && camTrack.readyState === 'live') {
      await replaceVideoTrackEverywhere(camTrack);
      // Lokal ko'rinishni ham kameraga qaytaramiz
      const stream = localStreamRef.current;
      if (stream) {
        stream.getVideoTracks().forEach((t) => { if (t !== camTrack) stream.removeTrack(t); });
        if (!stream.getVideoTracks().includes(camTrack)) stream.addTrack(camTrack);
        setLocalStream(new MediaStream(stream.getTracks()));
      }
    } else {
      // Kamera track o'lib qolgan bo'lsa qayta olamiz
      try {
        const fresh = await navigator.mediaDevices.getUserMedia({ video: VIDEO_CONSTRAINTS });
        const newTrack = fresh.getVideoTracks()[0];
        newTrack.enabled = camOn;
        cameraTrackRef.current = newTrack;
        await replaceVideoTrackEverywhere(newTrack);
        const stream = localStreamRef.current;
        if (stream) {
          stream.getVideoTracks().forEach((t) => stream.removeTrack(t));
          stream.addTrack(newTrack);
          setLocalStream(new MediaStream(stream.getTracks()));
        }
      } catch { /* kamera yo'q — shunchaki video o'chadi */ }
    }

    setSharing(false);
    if (joinedRef.current) socket.emit('media-state', { sharing: false });
  }, [camOn, replaceVideoTrackEverywhere]);

  const toggleShare = useCallback(async () => {
    if (sharing) return stopShare();

    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 15, max: 30 }, cursor: 'always' },
        audio: false,
      });
      screenStreamRef.current = screen;
      const screenTrack = screen.getVideoTracks()[0];
      screenTrack.contentHint = 'detail';

      await replaceVideoTrackEverywhere(screenTrack);

      // Lokal ko'rinishda ham ekranni ko'rsatamiz
      const stream = localStreamRef.current;
      if (stream) {
        stream.getVideoTracks().forEach((t) => stream.removeTrack(t));
        stream.addTrack(screenTrack);
        setLocalStream(new MediaStream(stream.getTracks()));
      } else {
        localStreamRef.current = screen;
        setLocalStream(screen);
      }

      // Brauzerning "Stop sharing" tugmasi bosilganda
      screenTrack.onended = () => { stopShare(); };

      setSharing(true);
      if (joinedRef.current) socket.emit('media-state', { sharing: true });
    } catch (e) {
      if (e.name !== 'NotAllowedError') console.error('Ekran ulashish xatosi', e);
    }
  }, [sharing, stopShare, replaceVideoTrackEverywhere]);

  const toggleHand = useCallback(() => {
    const next = !handRaised;
    setHandRaised(next);
    if (joinedRef.current) socket.emit('media-state', { handRaised: next });
  }, [handRaised]);

  const sendMessage = useCallback((text) => {
    if (text.trim()) socket.emit('chat-message', { text: text.trim() });
  }, []);

  const sendReaction = useCallback((emoji) => {
    socket.emit('reaction', { emoji });
  }, []);

  const kick = useCallback((socketId) => {
    socket.emit('kick', { socketId });
  }, []);

  const switchCamera = useCallback(async (deviceId) => {
    try {
      const fresh = await navigator.mediaDevices.getUserMedia({
        video: { ...VIDEO_CONSTRAINTS, deviceId: { exact: deviceId } },
      });
      const newTrack = fresh.getVideoTracks()[0];
      newTrack.enabled = camOn;
      cameraTrackRef.current?.stop();
      cameraTrackRef.current = newTrack;

      if (!sharing) await replaceVideoTrackEverywhere(newTrack);

      const stream = localStreamRef.current;
      if (stream && !sharing) {
        stream.getVideoTracks().forEach((t) => stream.removeTrack(t));
        stream.addTrack(newTrack);
        setLocalStream(new MediaStream(stream.getTracks()));
      }
    } catch (e) { console.error('Kamera almashtirilmadi', e); }
  }, [camOn, sharing, replaceVideoTrackEverywhere]);

  const switchMic = useCallback(async (deviceId) => {
    try {
      const fresh = await navigator.mediaDevices.getUserMedia({
        audio: { ...AUDIO_CONSTRAINTS, deviceId: { exact: deviceId } },
      });
      const newTrack = fresh.getAudioTracks()[0];
      newTrack.enabled = micOn;

      pcsRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'audio');
        sender?.replaceTrack(newTrack);
      });

      const stream = localStreamRef.current;
      if (stream) {
        stream.getAudioTracks().forEach((t) => { t.stop(); stream.removeTrack(t); });
        stream.addTrack(newTrack);
        setLocalStream(new MediaStream(stream.getTracks()));
      }
    } catch (e) { console.error('Mikrofon almashtirilmadi', e); }
  }, [micOn]);

  /* ------------------- 8. Kim gapirayotganini aniqlash ----------------- */
  useEffect(() => {
    if (phase !== 'in-call') return;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const nodes = new Map(); // id -> { source, analyser, data }
    let raf = 0;

    const ensureNode = (id, stream) => {
      if (!stream || nodes.has(id) || !stream.getAudioTracks().length) return;
      try {
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.6;
        source.connect(analyser);
        nodes.set(id, { source, analyser, data: new Uint8Array(analyser.frequencyBinCount) });
      } catch { /* ignore */ }
    };

    let last = 0;
    const tick = (ts) => {
      raf = requestAnimationFrame(tick);
      if (ts - last < 180) return;
      last = ts;

      if (localStreamRef.current) ensureNode('self', localStreamRef.current);

      const loud = [];
      nodes.forEach(({ analyser, data }, id) => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) sum += data[i];
        if (sum / data.length > 12) loud.push(id);
      });
      setSpeakingIds((prev) =>
        prev.length === loud.length && prev.every((x) => loud.includes(x)) ? prev : loud,
      );
    };
    raf = requestAnimationFrame(tick);

    const syncNodes = () => {
      participants.forEach((p) => ensureNode(p.socketId, p.stream));
    };
    syncNodes();
    const interval = setInterval(syncNodes, 1000);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(interval);
      nodes.forEach(({ source }) => { try { source.disconnect(); } catch { /* ignore */ } });
      ctx.close().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  /* ------------------------------ natija ------------------------------- */
  const self = useMemo(
    () => ({
      socketId: selfId || 'self',
      name: displayName,
      micOn,
      camOn,
      sharing,
      handRaised,
      isHost,
      isSelf: true,
      stream: localStream,
    }),
    [selfId, displayName, micOn, camOn, sharing, handRaised, isHost, localStream],
  );

  const speaking = useMemo(() => new Set(speakingIds), [speakingIds]);

  return {
    phase,
    error,
    mediaError,
    self,
    participants,
    messages,
    reactions,
    toasts,
    devices,
    speaking,
    micOn,
    camOn,
    sharing,
    handRaised,
    localStream,
    join,
    leave,
    toggleMic,
    toggleCam,
    toggleShare,
    toggleHand,
    sendMessage,
    sendReaction,
    kick,
    switchCamera,
    switchMic,
    retryMedia: startLocalMedia,
  };
}
