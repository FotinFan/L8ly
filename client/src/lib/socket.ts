import { io, Socket } from 'socket.io-client';
import type { Message } from '@shared/schema';

class SocketManager {
  private socket: Socket | null = null;
  private messageListeners: Set<(message: Message) => void> = new Set();

  connect() {
    if (this.socket?.connected) return;
    
    this.socket = io(window.location.origin, {
      transports: ['websocket', 'polling']
    });

    this.socket.on('connect', () => {
      console.log('Connected to WebSocket server');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
    });

    this.socket.on('newMessage', (message: Message) => {
      this.messageListeners.forEach(listener => listener(message));
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  onMessage(callback: (message: Message) => void) {
    this.messageListeners.add(callback);
    return () => {
      this.messageListeners.delete(callback);
    };
  }

  isConnected() {
    return this.socket?.connected || false;
  }
}

export const socketManager = new SocketManager();