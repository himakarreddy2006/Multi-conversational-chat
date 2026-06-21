const WS_BASE = process.env.REACT_APP_WS_URL || 'ws://localhost:8000';

class WebSocketService {
  constructor() {
    this.socket    = null;
    this.roomType  = null;
    this.roomId    = null;
    this.listeners = {};
    this.reconnectTimer = null;
    this.reconnectDelay = 2000;
    this.maxReconnects  = 5;
    this.reconnectCount = 0;
    this.manualClose    = false;
  }

  connect(roomType, roomId) {
    this.roomType = roomType;
    this.roomId   = roomId;
    this.manualClose = false;
    const token = localStorage.getItem('access_token');
    const url   = `${WS_BASE}/ws/${roomType}/${roomId}/?token=${token}`;

    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      this.reconnectCount = 0;
      this.emit('connected', {});
    };

    this.socket.onmessage = e => {
      try {
        const data = JSON.parse(e.data);
        this.emit(data.type, data);
        this.emit('*', data);
      } catch {}
    };

    this.socket.onclose = e => {
      this.emit('disconnected', { code: e.code });
      if (!this.manualClose && this.reconnectCount < this.maxReconnects) {
        this.reconnectTimer = setTimeout(() => {
          this.reconnectCount++;
          this.connect(this.roomType, this.roomId);
        }, this.reconnectDelay * this.reconnectCount);
      }
    };

    this.socket.onerror = err => this.emit('error', err);
  }

  disconnect() {
    this.manualClose = true;
    clearTimeout(this.reconnectTimer);
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  send(type, payload = {}) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type, ...payload }));
    }
  }

  // ── Typed helpers ────────────────────────────────────────
  sendMessage(content, replyTo = null) {
    this.send('message.send', { content, reply_to: replyTo });
  }

  editMessage(messageId, content) {
    this.send('message.edit', { message_id: messageId, content });
  }

  deleteMessage(messageId) {
    this.send('message.delete', { message_id: messageId });
  }

  sendReaction(messageId, emoji, action = 'add') {
    this.send('message.reaction', { message_id: messageId, emoji, action });
  }

  startTyping() { this.send('typing.start'); }
  stopTyping()  { this.send('typing.stop');  }

  markRead(messageId) {
    this.send('read.update', { message_id: messageId });
  }

  // ── Event emitter ────────────────────────────────────────
  on(event, cb) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(cb);
    return () => this.off(event, cb);
  }

  off(event, cb) {
    this.listeners[event] = (this.listeners[event] || []).filter(l => l !== cb);
  }

  emit(event, data) {
    (this.listeners[event] || []).forEach(cb => cb(data));
  }
}

export default new WebSocketService();
