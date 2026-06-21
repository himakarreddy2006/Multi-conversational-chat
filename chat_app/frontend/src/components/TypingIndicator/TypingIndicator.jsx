import React from 'react';

export default function TypingIndicator({ users }) {
  if (!users || users.length === 0) return <div className="typing-indicator" />;

  const names = users.map(u => u.username);
  let text = '';
  if (names.length === 1) text = `${names[0]} is typing…`;
  else if (names.length === 2) text = `${names[0]} and ${names[1]} are typing…`;
  else text = 'Several people are typing…';

  return (
    <div className="typing-indicator">
      <span className="typing-dots">
        <span /><span /><span />
      </span>
      {' '}<strong>{text}</strong>
    </div>
  );
}
