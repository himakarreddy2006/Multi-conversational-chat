import React, { useState } from 'react';

const STATUS_LABEL = {
  online:  'Online',
  idle:    'Idle',
  dnd:     'Do Not Disturb',
  offline: 'Offline',
};

const STATUS_COLOR = {
  online:  '#23a559',
  idle:    '#f0b232',
  dnd:     '#f23f43',
  offline: '#80848e',
};

export default function UserStatusBadge({ user, showLabel = false }) {
  const [hover, setHover] = useState(false);
  const status = user?.status || 'offline';

  return (
    <div
      style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', position: 'relative' }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <span style={{
        width:  10, height: 10,
        borderRadius: '50%',
        background: STATUS_COLOR[status],
        flexShrink: 0,
        boxShadow: `0 0 0 2px var(--bg-secondary)`,
        display: 'inline-block',
      }} />

      {showLabel && (
        <span style={{ fontSize: '.8125rem', color: 'var(--text-muted)' }}>
          {STATUS_LABEL[status]}
        </span>
      )}

      {hover && !showLabel && (
        <div style={{
          position: 'absolute', bottom: '140%', left: '50%', transform: 'translateX(-50%)',
          background: 'var(--bg-tertiary)', color: 'var(--text-primary)',
          padding: '.25rem .5rem', borderRadius: 4, fontSize: '.75rem',
          whiteSpace: 'nowrap', pointerEvents: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,.4)', zIndex: 100,
        }}>
          {STATUS_LABEL[status]}
        </div>
      )}
    </div>
  );
}
