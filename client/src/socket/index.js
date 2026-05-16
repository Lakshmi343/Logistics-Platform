import { io } from 'socket.io-client';

const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
  autoConnect: false,
  withCredentials: true
});

export const connectSocket = (room) => {
  if (!socket.connected) {
    socket.connect();
    if (room) {
      socket.emit('joinRoom', room);
    }
  }
};

export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};

export default socket;
