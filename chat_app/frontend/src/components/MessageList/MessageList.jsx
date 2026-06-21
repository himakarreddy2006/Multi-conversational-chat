import React, { useEffect, useRef, useState, useCallback } from 'react';
import { format, isToday, isYesterday, isSameDay } from 'date-fns';
import { Edit2, Trash2, Pin, Reply, Smile } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import Avatar from '../UserStatus/Avatar';
import { useAuth } from '../../context/AuthContext';
import wsService from '../../services/websocket';
import { messageAPI } from '../../services/api';
import toast from 'react-hot-toast';

function formatDate(date) {
  if (isToday(date))     return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'MMMM d, yyyy');
}

function Attachment({ att }) {
  if (att.file_type === 'image') {
    return <img className="attachment-img" src={att.url} alt={att.filename} />;
  }
  return (
    <div className="attachment-file">
      <span>📎</span>
      <div>
        <a href={att.url} target="_blank" rel="noreferrer">{att.filename}</a>
        <div style={{ fontSize: '.75rem', color: 'var(--text-dim)' }}>
          {(att.file_size / 1024).toFixed(1)} KB
        </div>
      </div>
    </div>
  );
}

function MessageActions({ message, currentUser, onReply, onEdit, onDelete }) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const isOwn = message.author?.id === currentUser?.id;

  const handleReact = ({ emoji }) => {
    wsService.sendReaction(message.id, emoji, 'add');
    setEmojiOpen(false);
  };

  return (
    <div className="msg-actions">
      <div style={{ position: 'relative' }}>
        {emojiOpen && (
          <div className="emoji-picker-wrapper">
            <EmojiPicker onEmojiClick={handleReact} theme="dark" height={300} />
          </div>
        )}
        <button className="msg-action-btn" title="React" onClick={() => setEmojiOpen(s => !s)}>
          <Smile size={16} />
        </button>
      </div>
      <button className="msg-action-btn" title="Reply" onClick={() => onReply(message)}>
        <Reply size={16} />
      </button>
      {isOwn && (
        <button className="msg-action-btn" title="Edit" onClick={() => onEdit(message)}>
          <Edit2 size={16} />
        </button>
      )}
      {isOwn && (
        <button className="msg-action-btn" title="Delete"
          style={{ color: 'var(--red)' }} onClick={() => onDelete(message.id)}>
          <Trash2 size={16} />
        </button>
      )}
      <button className="msg-action-btn" title="Pin"
        onClick={() => messageAPI.pin(message.id).then(() => toast.success('Pinned!'))}>
        <Pin size={16} />
      </button>
    </div>
  );
}

function EditInput({ message, onDone }) {
  const [val, setVal] = useState(message.content);

  const submit = () => {
    if (val.trim() && val !== message.content) {
      wsService.editMessage(message.id, val.trim());
    }
    onDone();
  };

  return (
    <div>
      <input
        autoFocus
        style={{ width: '100%', background: 'var(--bg-tertiary)', border: '1px solid var(--brand)',
                  borderRadius: 6, padding: '.5rem .75rem', color: 'var(--text-primary)', outline: 'none' }}
        value={val}
        onChange={e => setVal(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') submit();
          if (e.key === 'Escape') onDone();
        }}
      />
      <div style={{ fontSize: '.75rem', color: 'var(--text-dim)', marginTop: '.25rem' }}>
        ESC to cancel · Enter to save
      </div>
    </div>
  );
}

export default function MessageList({ messages, onLoadMore, hasMore, onReply }) {
  const { user } = useAuth();
  const bottomRef = useRef(null);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleDelete = useCallback(async id => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await messageAPI.delete(id);
    } catch {
      toast.error('Could not delete message.');
    }
  }, []);

  const handleReact = useCallback((msgId, emoji, existing) => {
    const action = existing ? 'remove' : 'add';
    wsService.sendReaction(msgId, emoji, action);
  }, []);

  // Group messages by date and consecutive author
  const grouped = [];
  let lastDate = null;
  let lastAuthorId = null;
  let lastTime = null;

  messages.forEach((msg, i) => {
    const date = new Date(msg.created_at);
    const dateStr = formatDate(date);

    if (dateStr !== lastDate) {
      grouped.push({ type: 'divider', date: dateStr, key: `div-${i}` });
      lastDate      = dateStr;
      lastAuthorId  = null;
      lastTime      = null;
    }

    const isContinuation =
      msg.author?.id === lastAuthorId &&
      lastTime && (date - lastTime) < 5 * 60 * 1000 &&
      !msg.reply_to;

    grouped.push({ type: 'message', msg, isContinuation, key: msg.id });
    lastAuthorId = msg.author?.id;
    lastTime     = date;
  });

  return (
    <div className="messages-container">
      {hasMore && (
        <button className="load-more-btn" onClick={onLoadMore}>
          Load earlier messages
        </button>
      )}

      {grouped.map(item => {
        if (item.type === 'divider') {
          return (
            <div key={item.key} className="date-divider">
              {item.date}
            </div>
          );
        }

        const { msg, isContinuation } = item;
        const isDeleted = msg.is_deleted;

        return (
          <div key={msg.id} className={`message-group ${isContinuation ? 'continuation' : ''}`}>
            <div className="msg-layout">
              {!isContinuation && (
                <div className="msg-avatar">
                  <Avatar user={msg.author} showStatus />
                </div>
              )}
              <div className="msg-content" style={isContinuation ? { paddingLeft: 56 } : {}}>
                {!isContinuation && (
                  <div className="msg-meta">
                    <span className="msg-author">{msg.author?.display_name || msg.author?.username}</span>
                    <span className="msg-time">
                      {format(new Date(msg.created_at), 'h:mm a')}
                    </span>
                  </div>
                )}

                {msg.reply_to && (
                  <div className="reply-bar">
                    <Avatar user={{ username: msg.reply_to.author }} size="sm" />
                    <span className="reply-author">{msg.reply_to.author}</span>
                    <span>{msg.reply_to.content}</span>
                  </div>
                )}

                {editingId === msg.id ? (
                  <EditInput message={msg} onDone={() => setEditingId(null)} />
                ) : (
                  <div className={`msg-text ${isDeleted ? 'deleted' : ''}`}>
                    {isDeleted
                      ? 'This message was deleted.'
                      : msg.content}
                    {msg.is_edited && !isDeleted && (
                      <span className="msg-edited">(edited)</span>
                    )}
                  </div>
                )}

                {/* Attachments */}
                {msg.attachments?.length > 0 && (
                  <div className="attachments">
                    {msg.attachments.map(att => (
                      <Attachment key={att.id} att={att} />
                    ))}
                  </div>
                )}

                {/* Reactions */}
                {msg.reactions?.length > 0 && (
                  <div className="reactions">
                    {Object.entries(
                      msg.reactions.reduce((acc, r) => {
                        acc[r.emoji] = acc[r.emoji] || { count: 0, users: [], mine: false };
                        acc[r.emoji].count++;
                        acc[r.emoji].users.push(r.user_id);
                        if (r.user_id === user?.id) acc[r.emoji].mine = true;
                        return acc;
                      }, {})
                    ).map(([emoji, data]) => (
                      <button
                        key={emoji}
                        className={`reaction-pill ${data.mine ? 'mine' : ''}`}
                        onClick={() => handleReact(msg.id, emoji, data.mine)}
                        title={`${data.count} reaction(s)`}
                      >
                        {emoji}
                        <span className="reaction-count">{data.count}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Hover actions */}
            {!isDeleted && (
              <MessageActions
                message={msg}
                currentUser={user}
                onReply={onReply}
                onEdit={m => setEditingId(m.id)}
                onDelete={handleDelete}
              />
            )}
          </div>
        );
      })}

      <div ref={bottomRef} />
    </div>
  );
}
