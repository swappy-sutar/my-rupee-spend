import { io } from 'socket.io-client';
import { APP_CONFIG } from '../constants/appConfig';

let socketInstance = null;

function resolveSocketUrl() {
  const apiUrl = APP_CONFIG.apiBaseUrl || '';
  if (apiUrl.startsWith('http://') || apiUrl.startsWith('https://')) {
    return apiUrl.replace(/\/api\/v\d+\/?$/i, '');
  }
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000';
}

export function connectSharedTripSocket(accessToken) {
  if (!accessToken) return null;

  if (socketInstance) {
    socketInstance.auth = { token: accessToken };
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  socketInstance = io(resolveSocketUrl(), {
    auth: { token: accessToken },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 8000,
  });

  return socketInstance;
}

export function updateSocketAuthToken(accessToken) {
  if (socketInstance && accessToken) {
    socketInstance.auth = { token: accessToken };
  }
}

export function getSharedTripSocket() {
  return socketInstance;
}

export function disconnectSharedTripSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
