import React from 'react';

const STATUS_COLORS = { online: '#23a559', idle: '#f0b232', dnd: '#f23f43', offline: '#80848e' };

export default function Avatar({ user, size = 'md', showStatus = false, onClick }) {
  const cls = size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : '';
  const letter = (user?.display_name || user?.username || '?')[0].toUpperCase();
  const hue = (user?.username || '').charCodeAt(0) % 360;
  const bg  = `hsl(${hue},55%,40%)`;

  return (
    <div className={`avatar ${cls}`} style={{ background: bg }} onClick={onClick}>
      {user?.avatar_url
        ? <img src={user.avatar_url} alt={user.username} />
        : letter}
      {showStatus && user?.status && (
        <span
          className={`status-dot ${user.status}`}
          style={{ background: STATUS_COLORS[user.status] || STATUS_COLORS.offline }}
        />
      )}
    </div>
  );
}
