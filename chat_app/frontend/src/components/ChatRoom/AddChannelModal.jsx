import React, { useState } from 'react';
import { Hash, Volume2 } from 'lucide-react';
import { channelAPI } from '../../services/api';
import toast from 'react-hot-toast';

export default function AddChannelModal({ serverId, categoryId, onClose, onCreated }) {
  const [name,  setName]  = useState('');
  const [kind,  setKind]  = useState('text');
  const [topic, setTopic] = useState('');
  const [busy,  setBusy]  = useState(false);

  const create = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const { data } = await channelAPI.create(serverId, {
        name:     name.toLowerCase().replace(/\s+/g, '-').trim(),
        kind,
        topic,
        category: categoryId,
      });
      onCreated(data);
      toast.success(`#${data.name} created!`);
      onClose();
    } catch {
      toast.error('Could not create channel.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create Channel</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>Channel Type</label>
            <div style={{ display: 'flex', gap: '.5rem' }}>
              {[['text','Text Channel',<Hash size={16}/>],['voice','Voice Channel',<Volume2 size={16}/>]].map(([val,lbl,icon]) => (
                <button key={val} onClick={() => setKind(val)}
                  className={`btn ${kind === val ? 'btn-brand' : 'btn-outline'}`}
                  style={{ flex: 1, gap: '.4rem' }}>
                  {icon} {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Channel Name</label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '.75rem', top: '50%', transform: 'translateY(-50%)',
                              color: 'var(--text-muted)' }}>
                {kind === 'text' ? <Hash size={16} /> : <Volume2 size={16} />}
              </span>
              <input className="form-input" style={{ paddingLeft: '2.25rem' }}
                placeholder="new-channel" autoFocus
                value={name} onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && create()} />
            </div>
          </div>

          {kind === 'text' && (
            <div className="form-group">
              <label>Topic (optional)</label>
              <input className="form-input" placeholder="What's this channel about?"
                value={topic} onChange={e => setTopic(e.target.value)} />
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-brand" onClick={create} disabled={busy || !name.trim()}>
            {busy ? 'Creating…' : 'Create Channel'}
          </button>
        </div>
      </div>
    </div>
  );
}
