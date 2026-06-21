import { useEffect, useRef, useCallback } from 'react';
import wsService from '../services/websocket';

export function useWebSocket(roomType, roomId) {
  const typingTimeout = useRef(null);

  const sendMessage = useCallback((content, replyTo = null) => {
    wsService.sendMessage(content, replyTo);
  }, []);

  const editMessage = useCallback((id, content) => {
    wsService.editMessage(id, content);
  }, []);

  const deleteMessage = useCallback(id => {
    wsService.deleteMessage(id);
  }, []);

  const react = useCallback((msgId, emoji, action = 'add') => {
    wsService.sendReaction(msgId, emoji, action);
  }, []);

  const startTyping = useCallback(() => {
    wsService.startTyping();
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => wsService.stopTyping(), 3000);
  }, []);

  const stopTyping = useCallback(() => {
    clearTimeout(typingTimeout.current);
    wsService.stopTyping();
  }, []);

  const markRead = useCallback(msgId => {
    wsService.markRead(msgId);
  }, []);

  return { sendMessage, editMessage, deleteMessage, react, startTyping, stopTyping, markRead };
}
