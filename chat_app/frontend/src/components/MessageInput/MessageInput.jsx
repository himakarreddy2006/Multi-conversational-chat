import React, { useState, useRef, useCallback } from 'react';
import { Send, Smile, X } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import FileUpload from '../FileUpload/FileUpload';
import { useWebSocket } from '../../hooks/useWebSocket';
import wsService from '../../services/websocket';

export default function MessageInput({ channelName, replyTo, onClearReply, onSendFile }) {
  const [text,        setText]        = useState('');
  const [files,       setFiles]       = useState([]);
  const [showEmoji,   setShowEmoji]   = useState(false);
  const textareaRef = useRef(null);
  const { startTyping, stopTyping } = useWebSocket();

  const handleKeyDown = useCallback(e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [text, files]);

  const handleSend = useCallback(() => {
    const content = text.trim();
    if (!content && files.length === 0) return;

    if (files.length > 0) {
      onSendFile(content, files, replyTo?.id);
      setFiles([]);
    } else {
      wsService.sendMessage(content, replyTo?.id || null);
    }

    setText('');
    onClearReply?.();
    stopTyping();
    textareaRef.current?.focus();
  }, [text, files, replyTo, onSendFile, stopTyping, onClearReply]);

  const handleChange = e => {
    setText(e.target.value);
    if (e.target.value) startTyping(); else stopTyping();
    // Auto-resize
    const ta = textareaRef.current;
    if (ta) { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
  };

  const handleEmoji = ({ emoji }) => {
    setText(prev => prev + emoji);
    setShowEmoji(false);
    textareaRef.current?.focus();
  };

  return (
    <div className="message-input-area">
      {replyTo && (
        <div className="reply-preview">
          <span>Replying to <strong style={{ color: 'var(--brand-light)' }}>{replyTo.author?.username}</strong>:&nbsp;</span>
          <span className="reply-content">{replyTo.content}</span>
          <button onClick={onClearReply}><X size={16} /></button>
        </div>
      )}

      <div className="input-box" style={{ position: 'relative' }}>
        <FileUpload files={files} onAdd={setFiles} onRemove={i => setFiles(f => f.filter((_, idx) => idx !== i))} />

        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={`Message #${channelName || 'general'}`}
        />

        <div style={{ position: 'relative' }}>
          {showEmoji && (
            <div className="emoji-picker-wrapper">
              <EmojiPicker onEmojiClick={handleEmoji} theme="dark" height={350} />
            </div>
          )}
          <button className="input-btn" onClick={() => setShowEmoji(s => !s)} title="Emoji">
            <Smile size={20} />
          </button>
        </div>

        <button className="input-btn" onClick={handleSend} title="Send"
          style={{ color: (text.trim() || files.length) ? 'var(--brand)' : undefined }}>
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}
