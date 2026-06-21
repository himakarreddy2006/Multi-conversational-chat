import React, { useState, useEffect, useCallback } from 'react';
import { Hash, Users, Search, Pin } from 'lucide-react';
import { WebSocketProvider, useWS } from '../../context/WebSocketContext';
import MessageList from '../MessageList/MessageList';
import MessageInput from '../MessageInput/MessageInput';
import TypingIndicator from '../TypingIndicator/TypingIndicator';
import { channelAPI, dmAPI } from '../../services/api';
import toast from 'react-hot-toast';

function ChatInner({ channel, dmRoom, showMembers, onToggleMembers }) {
  const { messages, setMessages, prependMessages, typing } = useWS();
  const [replyTo,    setReplyTo]    = useState(null);
  const [cursor,     setCursor]     = useState(null);
  const [hasMore,    setHasMore]    = useState(true);
  const [searching,  setSearching]  = useState(false);
  const [searchQ,    setSearchQ]    = useState('');

  // Load initial messages via REST
  useEffect(() => {
    setMessages([]);
    setCursor(null);
    setHasMore(true);
    loadMessages();
  }, [channel?.id, dmRoom?.id]);

  const loadMessages = useCallback(async (before = null, q = '') => {
    try {
      const params = { ordering: '-created_at', page_size: 50 };
      if (before) params.cursor = before;
      if (q)      params.q = q;

      let res;
      if (channel) {
        res = await channelAPI.messages(channel.id, params);
      } else if (dmRoom) {
        res = await dmAPI.messages(dmRoom.id, params);
      }
      if (!res) return;

      const { results, next } = res.data;
      const ordered = [...results].reverse();

      if (before) {
        prependMessages(ordered);
      } else {
        setMessages(ordered);
      }
      setHasMore(!!next);
      if (next) {
        const url = new URL(next);
        setCursor(url.searchParams.get('cursor'));
      }
    } catch {
      toast.error('Could not load messages.');
    }
  }, [channel?.id, dmRoom?.id]);

  const handleSendFile = useCallback(async (content, files, replyToId) => {
    try {
      const fd = new FormData();
      if (content) fd.append('content', content);
      if (replyToId) fd.append('reply_to', replyToId);
      files.forEach(f => fd.append('files', f));

      if (channel) {
        await channelAPI.send(channel.id, fd);
      } else if (dmRoom) {
        await dmAPI.send(dmRoom.id, fd);
      }
    } catch {
      toast.error('File upload failed.');
    }
  }, [channel?.id, dmRoom?.id]);

  const name    = channel ? channel.name : dmRoom?.name || 'Direct Message';
  const isGroup = !!channel;

  return (
    <div className="main-area">
      {/* Header */}
      <div className="channel-header">
        {isGroup
          ? <Hash size={20} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          : <span style={{ fontSize: 20 }}>💬</span>}
        <span className="ch-name">{name}</span>
        {channel?.topic && <span className="ch-topic">{channel.topic}</span>}

        <div className="header-actions">
          <button className="header-btn" title="Search" onClick={() => setSearching(s => !s)}>
            <Search size={20} />
          </button>
          <button className="header-btn" title="Pinned">
            <Pin size={20} />
          </button>
          {isGroup && (
            <button className="header-btn" title="Members" onClick={onToggleMembers}>
              <Users size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Search bar */}
      {searching && (
        <div style={{ padding: '.5rem 1rem', borderBottom: '1px solid var(--border)' }}>
          <div className="search-bar">
            <Search size={14} />
            <input
              autoFocus
              placeholder="Search messages…"
              value={searchQ}
              onChange={e => { setSearchQ(e.target.value); loadMessages(null, e.target.value); }}
            />
          </div>
        </div>
      )}

      {/* Messages */}
      <MessageList
        messages={messages}
        hasMore={hasMore}
        onLoadMore={() => loadMessages(cursor)}
        onReply={setReplyTo}
      />

      {/* Typing */}
      <TypingIndicator users={typing} />

      {/* Input */}
      <MessageInput
        channelName={name}
        replyTo={replyTo}
        onClearReply={() => setReplyTo(null)}
        onSendFile={handleSendFile}
      />
    </div>
  );
}

export default function ChatRoom({ channel, dmRoom, showMembers, onToggleMembers }) {
  const roomType = channel ? 'channel' : 'dm';
  const roomId   = channel?.id || dmRoom?.id;

  if (!roomId) {
    return (
      <div className="main-area empty-state">
        <Hash size={64} />
        <h3>Select a channel</h3>
        <p>Pick a channel from the left sidebar to start chatting.</p>
      </div>
    );
  }

  return (
    <WebSocketProvider roomType={roomType} roomId={roomId}>
      <ChatInner
        channel={channel}
        dmRoom={dmRoom}
        showMembers={showMembers}
        onToggleMembers={onToggleMembers}
      />
    </WebSocketProvider>
  );
}
