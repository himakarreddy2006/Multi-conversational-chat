import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Compass, MessageSquare, Settings, LogOut,
  ChevronDown, ChevronRight, Hash, Volume2, Mic, Headphones, UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import Avatar from '../components/UserStatus/Avatar';
import ChatRoom from '../components/ChatRoom/ChatRoom';
import ServerSettingsModal from '../components/ChatRoom/ServerSettingsModal';
import AddChannelModal from '../components/ChatRoom/AddChannelModal';
import NewDMModal from '../components/ChatRoom/NewDMModal';
import { serverAPI, channelAPI, dmAPI } from '../services/api';
import toast from 'react-hot-toast';

/* ── Server Icon ─────────────────────────────────────── */
function ServerIcon({ server, active, onClick }) {
  const letter = server.name[0].toUpperCase();
  const hue    = server.name.charCodeAt(0) % 360;
  return (
    <div
      className={`server-icon ${active ? 'active' : ''}`}
      onClick={onClick}
      title={server.name}
      style={{ background: server.icon_url ? undefined : `hsl(${hue},55%,35%)` }}
    >
      {server.icon_url ? <img src={server.icon_url} alt={server.name} /> : letter}
    </div>
  );
}

/* ── Create Server Modal ─────────────────────────────── */
function CreateServerModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      const { data } = await serverAPI.create(fd);
      onCreated(data);
      toast.success(`"${data.name}" created!`);
      onClose();
    } catch { toast.error('Could not create server.'); }
    finally { setBusy(false); }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create a Server</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>Server Name</label>
            <input className="form-input" autoFocus value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()}
              placeholder="My Awesome Server" />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-brand" onClick={submit} disabled={busy || !name.trim()}>
            {busy ? 'Creating…' : 'Create Server'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Join Server Modal ───────────────────────────────── */
function JoinServerModal({ onClose, onJoined }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!code.trim()) return;
    setBusy(true);
    try {
      const { data } = await serverAPI.join(code.trim());
      onJoined(data);
      toast.success(`Joined "${data.name}"!`);
      onClose();
    } catch { toast.error('Invalid invite code.'); }
    finally { setBusy(false); }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Join a Server</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>Invite Code</label>
            <input className="form-input" autoFocus value={code}
              onChange={e => setCode(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()}
              placeholder="Enter invite code (e.g. Ab3xYz12)" />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-brand" onClick={submit} disabled={busy || !code.trim()}>
            {busy ? 'Joining…' : 'Join Server'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Channel Sidebar ────────────────────────────────── */
function ChannelSidebar({ server, categories, setCategories, activeChannel, onSelectChannel, onOpenSettings }) {
  const [collapsed,   setCollapsed]   = useState({});
  const [addChanCat,  setAddChanCat]  = useState(null); // categoryId

  const toggle = id => setCollapsed(p => ({ ...p, [id]: !p[id] }));

  return (
    <>
      <div className="server-header" onClick={onOpenSettings}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {server.name}
        </span>
        <ChevronDown size={16} style={{ flexShrink: 0 }} />
      </div>

      <div className="channels-list">
        {categories.map(cat => (
          <div key={cat.id}>
            <div className="category-header" onClick={() => toggle(cat.id)}>
              {collapsed[cat.id] ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
              {cat.name}
              <button
                style={{ marginLeft:'auto', background:'none', border:'none',
                          color:'var(--text-muted)', cursor:'pointer', fontSize:18, lineHeight:1, padding:0 }}
                onClick={e => { e.stopPropagation(); setAddChanCat(cat.id); }}
                title="Add channel"
              >+</button>
            </div>

            {!collapsed[cat.id] && cat.channels?.map(ch => (
              <div
                key={ch.id}
                className={`channel-item ${activeChannel?.id === ch.id ? 'active' : ''}`}
                onClick={() => onSelectChannel(ch)}
              >
                {ch.kind === 'voice' ? <Volume2 size={16} /> : <Hash size={16} />}
                <span style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                  {ch.name}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>

      {addChanCat && (
        <AddChannelModal
          serverId={server.id}
          categoryId={addChanCat}
          onClose={() => setAddChanCat(null)}
          onCreated={newCh => {
            setCategories(prev => prev.map(c =>
              c.id === addChanCat
                ? { ...c, channels: [...(c.channels || []), newCh] }
                : c
            ));
          }}
        />
      )}
    </>
  );
}

/* ── DM Sidebar ─────────────────────────────────────── */
function DMSidebar({ dmRooms, setDMRooms, activeDM, onSelectDM, currentUser }) {
  const [showNewDM, setShowNewDM] = useState(false);

  return (
    <>
      <div className="server-header">
        <span>Direct Messages</span>
        <button
          style={{ background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer' }}
          title="New DM"
          onClick={() => setShowNewDM(true)}
        >
          <UserPlus size={16} />
        </button>
      </div>

      <div className="dm-list">
        {dmRooms.length === 0 && (
          <div style={{ padding:'1rem', color:'var(--text-dim)', fontSize:'.85rem', textAlign:'center' }}>
            No conversations yet.<br />
            <button className="auth-link" style={{ background:'none', border:'none', cursor:'pointer' }}
              onClick={() => setShowNewDM(true)}>Start one →</button>
          </div>
        )}
        {dmRooms.map(room => {
          const other = room.participants?.find(p => p.id !== currentUser?.id);
          const name  = room.is_group
            ? (room.name || room.participants?.map(p => p.username).join(', '))
            : (other?.display_name || other?.username || 'Unknown');
          return (
            <div
              key={room.id}
              className={`dm-item ${activeDM?.id === room.id ? 'active' : ''}`}
              onClick={() => onSelectDM(room)}
            >
              <div style={{ width:32, height:32, position:'relative', flexShrink:0 }}>
                <Avatar user={other || { username: name }} showStatus />
              </div>
              <div className="dm-info">
                <div className="dm-name">{name}</div>
                {room.last_message && (
                  <div className="dm-preview">
                    {room.last_message.content || '📎 Attachment'}
                  </div>
                )}
              </div>
              {room.unread_count > 0 && (
                <span className="unread-badge">{room.unread_count}</span>
              )}
            </div>
          );
        })}
      </div>

      {showNewDM && (
        <NewDMModal
          onClose={() => setShowNewDM(false)}
          onCreated={room => setDMRooms(prev => [room, ...prev.filter(r => r.id !== room.id)])}
        />
      )}
    </>
  );
}

/* ── Member List ────────────────────────────────────── */
function MemberList({ members }) {
  const online  = members.filter(m => m.user?.status !== 'offline');
  const offline = members.filter(m => m.user?.status === 'offline');
  return (
    <div className="member-list">
      {online.length > 0 && (
        <>
          <div className="member-group-title">Online — {online.length}</div>
          {online.map(m => (
            <div key={m.id} className="member-item">
              <Avatar user={m.user} showStatus />
              <span className="member-name">{m.nickname || m.user?.display_name || m.user?.username}</span>
            </div>
          ))}
        </>
      )}
      {offline.length > 0 && (
        <>
          <div className="member-group-title" style={{ marginTop:'.75rem' }}>
            Offline — {offline.length}
          </div>
          {offline.map(m => (
            <div key={m.id} className="member-item" style={{ opacity:.5 }}>
              <Avatar user={m.user} showStatus />
              <span className="member-name">{m.nickname || m.user?.display_name || m.user?.username}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

/* ── Main AppPage ────────────────────────────────────── */
export default function AppPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  useOnlineStatus(user);

  const [servers,       setServers]       = useState([]);
  const [activeServer,  setActiveServer]  = useState(null);
  const [categories,    setCategories]    = useState([]);
  const [members,       setMembers]       = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [dmRooms,       setDMRooms]       = useState([]);
  const [activeDM,      setActiveDM]      = useState(null);
  const [showDMs,       setShowDMs]       = useState(false);
  const [showMembers,   setShowMembers]   = useState(true);
  const [modal,         setModal]         = useState(null); // 'create'|'join'|'serverSettings'|null

  // Load servers + DMs on mount
  useEffect(() => {
    serverAPI.list().then(r => setServers(r.data)).catch(() => {});
    dmAPI.list().then(r => setDMRooms(r.data)).catch(() => {});
  }, []);

  // Load channels + members when server changes
  useEffect(() => {
    if (!activeServer) return;
    channelAPI.list(activeServer.id).then(r => {
      setCategories(r.data);
      const firstCh = r.data.flatMap(c => c.channels || []).find(c => c.kind === 'text');
      if (firstCh) setActiveChannel(firstCh);
    }).catch(() => {});
    serverAPI.members(activeServer.id).then(r => setMembers(r.data)).catch(() => {});
  }, [activeServer?.id]);

  const selectServer = srv => {
    setActiveServer(srv);
    setActiveDM(null);
    setActiveChannel(null);
    setShowDMs(false);
  };

  const selectDM = dm => {
    setActiveDM(dm);
    setActiveChannel(null);
    setActiveServer(null);
    setShowDMs(true);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">

      {/* ── Server Bar ────────────────────────────── */}
      <div className="server-bar">
        <div
          className={`server-icon ${showDMs && !activeServer ? 'active' : ''}`}
          onClick={() => { setShowDMs(true); setActiveServer(null); setActiveChannel(null); }}
          title="Direct Messages"
        >
          <MessageSquare size={24} />
        </div>

        <div className="server-bar-divider" />

        {servers.map(srv => (
          <ServerIcon
            key={srv.id}
            server={srv}
            active={activeServer?.id === srv.id}
            onClick={() => selectServer(srv)}
          />
        ))}

        <div className="server-bar-divider" />

        <div className="server-icon" title="Create a Server" onClick={() => setModal('create')}
          style={{ color:'var(--green)', fontSize:28, fontWeight:300 }}>
          +
        </div>
        <div className="server-icon" title="Join a Server" onClick={() => setModal('join')}>
          <Compass size={22} />
        </div>
      </div>

      {/* ── Channel / DM Sidebar ─────────────────── */}
      <div className="channel-sidebar">
        {showDMs || !activeServer ? (
          <DMSidebar
            dmRooms={dmRooms}
            setDMRooms={setDMRooms}
            activeDM={activeDM}
            onSelectDM={selectDM}
            currentUser={user}
          />
        ) : (
          <ChannelSidebar
            server={activeServer}
            categories={categories}
            setCategories={setCategories}
            activeChannel={activeChannel}
            onSelectChannel={ch => { setActiveChannel(ch); setActiveDM(null); }}
            onOpenSettings={() => setModal('serverSettings')}
          />
        )}

        {/* User panel */}
        <div className="user-panel">
          <Avatar user={user} showStatus />
          <div className="user-info">
            <div className="name">{user?.display_name || user?.username}</div>
            <div className="tag">#{user?.username}</div>
          </div>
          <div className="panel-actions">
            <button className="panel-btn" title="Mute"><Mic size={16} /></button>
            <button className="panel-btn" title="Deafen"><Headphones size={16} /></button>
            <button className="panel-btn" title="User Settings" onClick={() => navigate('/profile')}>
              <Settings size={16} />
            </button>
            <button className="panel-btn" title="Log Out" onClick={handleLogout}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Main Chat ─────────────────────────────── */}
      <ChatRoom
        channel={activeChannel}
        dmRoom={activeDM}
        showMembers={showMembers}
        onToggleMembers={() => setShowMembers(s => !s)}
      />

      {/* ── Member List ───────────────────────────── */}
      {showMembers && activeChannel && members.length > 0 && (
        <MemberList members={members} />
      )}

      {/* ── Modals ────────────────────────────────── */}
      {modal === 'create' && (
        <CreateServerModal
          onClose={() => setModal(null)}
          onCreated={srv => { setServers(p => [...p, srv]); selectServer(srv); }}
        />
      )}
      {modal === 'join' && (
        <JoinServerModal
          onClose={() => setModal(null)}
          onJoined={srv => { setServers(p => [...p, srv]); selectServer(srv); }}
        />
      )}
      {modal === 'serverSettings' && activeServer && (
        <ServerSettingsModal
          server={activeServer}
          onClose={() => setModal(null)}
          onUpdated={updated => {
            setServers(prev => prev.map(s => s.id === updated.id ? updated : s));
            setActiveServer(updated);
          }}
          onDeleted={id => {
            setServers(prev => prev.filter(s => s.id !== id));
            setActiveServer(null);
            setCategories([]);
            setActiveChannel(null);
          }}
        />
      )}
    </div>
  );
}
