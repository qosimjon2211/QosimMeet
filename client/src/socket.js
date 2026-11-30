import { io } from 'socket.io-client';

// Dev'da Vite proxy orqali, production'da bir xil origin orqali ishlaydi.
const URL = import.meta.env.VITE_SERVER_URL || '/';

export const socket = io(URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  reconnectionAttempts: 10,
});

export default socket;
