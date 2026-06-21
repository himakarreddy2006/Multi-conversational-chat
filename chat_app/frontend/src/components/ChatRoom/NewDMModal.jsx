import React, { useState, useEffect } from 'react';
import { Search, X, Plus } from 'lucide-react';
import { authAPI, dmAPI } from '../../services/api';
import Avatar from '../UserStatus/Avatar';
import toast from 'react-hot-toast';

export default function NewDMModal({ onClose, onCreated }) {
  const [query,    setQuery]    = useState('');
  const [results,  setResults]  = useState([]);
  const [selected, setSelected] = useState([]);
  const [busy,     setBusy]     = useState(false);
  const [groupName,setGroupName]= useState('');

  useEffect(() => {
    if (query.length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      try {
        const { data } = await authAPI.searchUsers(query);
        setResults(data.filter(u => !selected.find(s => s.id === u.id)));
      } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [query, selected]);

  const toggle = user => {
    setSelected(prev =>
      prev.find(u => u.id === user.id)
        ? prev.filter(u => u.id !== user.id)
        : [...prev, user]
    );
    setQuery('');
    setResults([]);
  };

  const create = async () => {
    if (!selected.length) return;
    setBusy(true);
    try {
      const { data } = await dmAPI.create({
        user_ids:  selected.map(u => u.id),
        name:      selected.length > 1 ? (groupName || selected.map(u => u.username).join(', ')) : '',
      });
      onCreated(data);
      toast.success('Conversation started!');
      onClose();
    } catch {
      toast.error('Could not start conversation.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>New Message</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {/* Selected tags */}
          <div style={{
            display: 'flex', flexWrap: 'wrap', gap: '.35rem',
            background: 'var(--bg-tertiary)', borderRadius: 8,
            padding: '.5rem', marginBottom: '.75rem', minHeight: 44,
            border: '1px solid var(--border)',
          }}>
            {selected.map(u => (
              <span key={u.id} style={{
                display: 'inline-flex', alignItems: 'center', gap: '.3rem',
                background: 'var(--brand)', color: 'white',
                borderRadius: 4, padding: '.2rem .5rem', fontSize: '.8rem', fontWeight: 600,
              }}>
                {u.display_name || u.username}
                <button onClick={() => toggle(u)}
                  style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: 0 }}>
                  <X size={12} />
                </button>
              </span>
            ))}
            <input
              autoFocus
              placeholder={selected.length ? 'Add more people…' : 'Find a user by username…'}
              value={query}
              onChange={e => setQuery(e.target.value)}
              style={{ background: 'none', border: 'none', outline: 'none',
                        color: 'var(--text-primary)', flex: 1, minWidth: 120, fontSize: '.9rem' }}
            />
          </div>

          {/* Search results */}
          {results.length > 0 && (
            <div style={{ background: 'var(--bg-tertiary)', borderRadius: 8,
                           border: '1px solid var(--border)', overflow: 'hidden', marginBottom: '.75rem' }}>
              {results.map(u => (
                <div key={u.id} onClick={() => toggle(u)}
                  style={{ display: 'flex', alignItems: 'center', gap: '.75rem',
                             padding: '.625rem .875rem', cursor: 'pointer' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = ''}
                >
                  <Avatar user={u} showStatus />
                  <div>
                    <div style={{ fontWeight: 600 }}>{u.display_name || u.username}</div>
                    <div style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>#{u.username}</div>
                  </div>
                  <Plus size={16} style={{ marginLeft: 'auto', color: 'var(--text-muted)' }} />
                </div>
              ))}
            </div>
          )}

          {/* Group name (if multiple selected) */}
          {selected.length > 1 && (
            <div className="form-group">
              <label>Group Name (optional)</label>
              <input className="form-input" placeholder="My Group"
                value={groupName} onChange={e => setGroupName(e.target.value)} />
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-brand" onClick={create}
            disabled={busy || !selected.length}>
            {busy ? 'Creating…' : selected.length > 1 ? 'Create Group DM' : 'Open DM'}
          </button>
        </div>
      </div>
    </div>
  );
}
