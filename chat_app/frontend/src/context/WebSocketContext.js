import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import wsService from '../services/websocket';

const WSContext = createContext(null);

export function WebSocketProvider({ children, roomType, roomId }) {
  const [connected, setConnected]     = useState(false);
  const [messages,  setMessages]      = useState([]);
  const [typing,    setTyping]        = useState([]);    // [{user_id, username}]
  const [presence,  setPresence]      = useState({});   // {user_id: status}
  const typingTimers = useRef({});

  useEffect(() => {
    if (!roomType || !roomId) return;

    wsService.connect(roomType, roomId);

    const unsubs = [
      wsService.on('connected',    () => setConnected(true)),
      wsService.on('disconnected', () => setConnected(false)),

      wsService.on('message.new', ({ message }) => {
        setMessages(prev => {
          if (prev.find(m => m.id === message.id)) return prev;
          return [...prev, message];
        });
      }),

      wsService.on('message.edited', ({ message }) => {
        setMessages(prev => prev.map(m => m.id === message.id ? message : m));
      }),

      wsService.on('message.deleted', ({ message_id }) => {
        setMessages(prev => prev.map(m =>
          m.id === message_id ? { ...m, is_deleted: true, content: '' } : m
        ));
      }),

      wsService.on('reaction.update', ({ message_id, emoji, action, user_id, username }) => {
        setMessages(prev => prev.map(m => {
          if (m.id !== message_id) return m;
          let reactions = [...(m.reactions || [])];
          if (action === 'add') {
            reactions = [...reactions, { emoji, user_id, username }];
          } else {
            reactions = reactions.filter(r => !(r.emoji === emoji && r.user_id === user_id));
          }
          return { ...m, reactions };
        }));
      }),

      wsService.on('typing', ({ user_id, username, typing: isTyping }) => {
        clearTimeout(typingTimers.current[user_id]);
        setTyping(prev => {
          const without = prev.filter(u => u.user_id !== user_id);
          if (!isTyping) return without;
          typingTimers.current[user_id] = setTimeout(() => {
            setTyping(p => p.filter(u => u.user_id !== user_id));
          }, 3000);
          return [...without, { user_id, username }];
        });
      }),

      wsService.on('presence', ({ user_id, status }) => {
        setPresence(prev => ({ ...prev, [user_id]: status }));
      }),
    ];

    return () => {
      unsubs.forEach(fn => fn());
      wsService.disconnect();
      setConnected(false);
      setMessages([]);
      setTyping([]);
    };
  }, [roomType, roomId]);

  const prependMessages = useCallback(older => {
    setMessages(prev => {
      const ids = new Set(prev.map(m => m.id));
      return [...older.filter(m => !ids.has(m.id)), ...prev];
    });
  }, []);

  return (
    <WSContext.Provider value={{
      connected, messages, setMessages, prependMessages,
      typing, presence, wsService,
    }}>
      {children}
    </WSContext.Provider>
  );
}

export const useWS = () => useContext(WSContext);
