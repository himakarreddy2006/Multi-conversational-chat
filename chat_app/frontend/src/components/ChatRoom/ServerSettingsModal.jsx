import React, { useState } from 'react';
import { Copy, Trash2, Save } from 'lucide-react';
import { serverAPI } from '../../services/api';
import toast from 'react-hot-toast';

export default function ServerSettingsModal({ server, onClose, onUpdated, onDeleted }) {
  const [name,    setName]    = useState(server.name);
  const [busy,    setBusy]    = useState(false);
  const [tab,     setTab]     = useState('overview');
  const inviteURL = `${window.location.origin}/invite/${server.invite_code}`;

  const copyInvite = () => {
    navigator.clipboard.writeText(inviteURL);
    toast.success('Invite link copied!');
  };

  const save = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const { data } = await serverAPI.update(server.id, { name: name.trim() });
      onUpdated(data);
      toast.success('Server updated.');
    } catch {
      toast.error('Could not update server.');
    } finally {
      setBusy(false);
    }
  };

  const deleteServer = async () => {
    if (!window.confirm(`Delete "${server.name}"? This cannot be undone.`)) return;
    try {
      await serverAPI.delete(server.id);
      onDeleted(server.id);
      toast.success('Server deleted.');
      onClose();
    } catch {
      toast.error('Could not delete server.');
    }
  };

  const TABS = ['overview', 'invite', 'danger'];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Server Settings</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Tab bar */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 1.25rem' }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                padding: '.625rem .875rem',
                color: tab === t ? 'var(--text-primary)' : 'var(--text-muted)',
                borderBottom: tab === t ? '2px solid var(--brand)' : '2px solid transparent',
                fontWeight: tab === t ? 600 : 400,
                textTransform: 'capitalize', fontSize: '.875rem',
              }}
            >{t}</button>
          ))}
        </div>

        <div className="modal-body">
          {tab === 'overview' && (
            <>
              <div className="form-group">
                <label>Server Name</label>
                <input className="form-input" value={name}
                  onChange={e => setName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && save()} />
              </div>
              <div className="form-group">
                <label>Member Count</label>
                <div style={{ color: 'var(--text-muted)', fontSize: '.9rem' }}>
                  {server.member_count} members
                </div>
              </div>
            </>
          )}

          {tab === 'invite' && (
            <>
              <p style={{ color: 'var(--text-muted)', fontSize: '.875rem', marginBottom: '1rem' }}>
                Share this link to let others join your server.
              </p>
              <div style={{ display: 'flex', gap: '.5rem' }}>
                <input className="form-input" readOnly value={inviteURL} style={{ flex: 1 }} />
                <button className="btn btn-brand" onClick={copyInvite}>
                  <Copy size={16} /> Copy
                </button>
              </div>
              <div style={{ marginTop: '.75rem', fontSize: '.8rem', color: 'var(--text-dim)' }}>
                Invite code: <strong>{server.invite_code}</strong>
              </div>
            </>
          )}

          {tab === 'danger' && (
            <div style={{ padding: '.5rem 0' }}>
              <div style={{
                background: 'rgba(242,63,67,.1)', border: '1px solid rgba(242,63,67,.3)',
                borderRadius: 8, padding: '1rem',
              }}>
                <div style={{ fontWeight: 700, color: 'var(--red)', marginBottom: '.35rem' }}>
                  Delete Server
                </div>
                <p style={{ fontSize: '.875rem', color: 'var(--text-muted)', marginBottom: '.75rem' }}>
                  Once you delete a server, there is no going back. All channels and messages will be permanently deleted.
                </p>
                <button className="btn btn-danger btn-sm" onClick={deleteServer}>
                  <Trash2 size={14} /> Delete Server
                </button>
              </div>
            </div>
          )}
        </div>

        {tab === 'overview' && (
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-brand" onClick={save} disabled={busy || !name.trim()}>
              <Save size={16} /> {busy ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
