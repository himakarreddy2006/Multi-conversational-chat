import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Save, Lock, Bell, Palette } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/UserStatus/Avatar';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = [
  { value: 'online', label: '🟢 Online' },
  { value: 'idle',   label: '🟡 Idle' },
  { value: 'dnd',    label: '🔴 Do Not Disturb' },
  { value: 'offline', label: '⚫ Invisible' },
];

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const fileRef  = useRef(null);

  const [tab,  setTab]  = useState('profile');
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    display_name:  user?.display_name  || '',
    bio:           user?.bio           || '',
    custom_status: user?.custom_status || '',
  });

  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '', confirm: '' });
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(user?.avatar_url || null);

  const set    = key => e => setForm(p => ({ ...p, [key]: e.target.value }));
  const setPw  = key => e => setPwForm(p => ({ ...p, [key]: e.target.value }));

  const handleAvatarChange = e => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatar(file);
    setPreview(URL.createObjectURL(file));
  };

  const saveProfile = async () => {
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (avatar) fd.append('avatar', avatar);
      const { data } = await authAPI.updateProfile(fd);
      updateUser(data);
      toast.success('Profile updated!');
    } catch {
      toast.error('Could not save profile.');
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    if (pwForm.new_password !== pwForm.confirm) { toast.error('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await authAPI.changePassword({ old_password: pwForm.old_password, new_password: pwForm.new_password });
      toast.success('Password changed!');
      setPwForm({ old_password: '', new_password: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.old_password?.[0] || 'Could not change password.');
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async value => {
    try {
      await authAPI.updateStatus({ status: value });
      updateUser({ status: value });
      toast.success('Status updated.');
    } catch {
      toast.error('Could not update status.');
    }
  };

  const TABS = [
    { id: 'profile',  label: 'My Account',   icon: <Palette size={16} /> },
    { id: 'password', label: 'Password',      icon: <Lock size={16} /> },
    { id: 'notifs',   label: 'Notifications', icon: <Bell size={16} /> },
  ];

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--bg-primary)' }}>
      {/* Sidebar */}
      <div style={{
        width: 220, background: 'var(--bg-secondary)', padding: '1.5rem .75rem',
        display: 'flex', flexDirection: 'column', gap: '.25rem',
      }}>
        <button
          onClick={() => navigate('/app')}
          className="btn btn-ghost btn-sm"
          style={{ justifyContent: 'flex-start', gap: '.5rem', marginBottom: '.75rem', color: 'var(--text-muted)' }}
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div style={{ fontSize: '.6875rem', fontWeight: 700, textTransform: 'uppercase',
                       letterSpacing: '.05em', color: 'var(--text-muted)', padding: '.5rem .5rem .25rem' }}>
          User Settings
        </div>

        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`btn btn-ghost btn-sm ${tab === t.id ? 'active' : ''}`}
            style={{
              justifyContent: 'flex-start', gap: '.5rem',
              background: tab === t.id ? 'var(--bg-active)' : undefined,
              color: tab === t.id ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '2rem 2.5rem' }}>
        <div style={{ maxWidth: 660 }}>

          {/* ── Profile tab ───────────────────────────── */}
          {tab === 'profile' && (
            <>
              <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>My Account</h2>

              {/* Banner + Avatar */}
              <div style={{
                background: 'linear-gradient(135deg, var(--brand), #7289da)',
                borderRadius: '8px 8px 0 0', height: 100, position: 'relative',
              }}>
                <div style={{ position: 'absolute', bottom: -40, left: 20 }}>
                  <div style={{ position: 'relative', display: 'inline-block' }}>
                    {preview
                      ? <img src={preview} alt="avatar"
                          style={{ width: 80, height: 80, borderRadius: '50%',
                                   border: '4px solid var(--bg-secondary)', objectFit: 'cover' }} />
                      : <Avatar user={user} size="lg"
                          style={{ border: '4px solid var(--bg-secondary)' }} />
                    }
                    <button
                      onClick={() => fileRef.current?.click()}
                      style={{
                        position: 'absolute', bottom: 0, right: 0,
                        width: 28, height: 28, borderRadius: '50%',
                        background: 'var(--brand)', border: '2px solid var(--bg-secondary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', color: 'white',
                      }}
                    >
                      <Camera size={14} />
                    </button>
                    <input ref={fileRef} type="file" accept="image/*"
                      style={{ display: 'none' }} onChange={handleAvatarChange} />
                  </div>
                </div>
              </div>

              {/* Info box */}
              <div style={{
                background: 'var(--bg-secondary)', borderRadius: '0 0 8px 8px',
                padding: '3rem 1.25rem 1.25rem', marginBottom: '1.5rem',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem', marginBottom: '.5rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '1.125rem' }}>
                    {user?.display_name || user?.username}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '.875rem' }}>#{user?.username}</span>
                </div>
                <div style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{user?.email}</div>
              </div>

              {/* Status */}
              <div style={{ background: 'var(--bg-secondary)', borderRadius: 8, padding: '1.25rem', marginBottom: '1rem' }}>
                <div style={{ fontWeight: 700, marginBottom: '.75rem', fontSize: '.9375rem' }}>Status</div>
                <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                  {STATUS_OPTIONS.map(s => (
                    <button
                      key={s.value}
                      onClick={() => changeStatus(s.value)}
                      className="btn btn-outline btn-sm"
                      style={{
                        background: user?.status === s.value ? 'var(--brand)' : undefined,
                        borderColor: user?.status === s.value ? 'var(--brand)' : undefined,
                        color: user?.status === s.value ? 'white' : undefined,
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div style={{ marginTop: '.75rem' }}>
                  <label style={{ fontSize: '.75rem', fontWeight: 700, textTransform: 'uppercase',
                                   letterSpacing: '.02em', color: 'var(--text-muted)', display: 'block', marginBottom: '.35rem' }}>
                    Custom Status
                  </label>
                  <input className="form-input" placeholder="Playing Valorant…"
                    value={form.custom_status}
                    onChange={set('custom_status')} />
                </div>
              </div>

              {/* Edit form */}
              <div style={{ background: 'var(--bg-secondary)', borderRadius: 8, padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, marginBottom: '.75rem', fontSize: '.9375rem' }}>Profile Info</div>
                <div className="form-group">
                  <label>Display Name</label>
                  <input className="form-input" value={form.display_name} onChange={set('display_name')} />
                </div>
                <div className="form-group">
                  <label>Bio</label>
                  <textarea className="form-input" rows={3} value={form.bio} onChange={set('bio')}
                    style={{ resize: 'vertical' }} />
                </div>
                <button className="btn btn-brand" onClick={saveProfile} disabled={busy}>
                  <Save size={16} /> {busy ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </>
          )}

          {/* ── Password tab ──────────────────────── */}
          {tab === 'password' && (
            <>
              <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Change Password</h2>
              <div style={{ background: 'var(--bg-secondary)', borderRadius: 8, padding: '1.25rem' }}>
                <div className="form-group">
                  <label>Current Password</label>
                  <input className="form-input" type="password"
                    value={pwForm.old_password} onChange={setPw('old_password')} />
                </div>
                <div className="form-group">
                  <label>New Password</label>
                  <input className="form-input" type="password"
                    value={pwForm.new_password} onChange={setPw('new_password')} />
                </div>
                <div className="form-group">
                  <label>Confirm New Password</label>
                  <input className="form-input" type="password"
                    value={pwForm.confirm} onChange={setPw('confirm')} />
                </div>
                <button className="btn btn-brand" onClick={changePassword} disabled={busy}>
                  <Lock size={16} /> {busy ? 'Changing…' : 'Change Password'}
                </button>
              </div>
            </>
          )}

          {/* ── Notifications tab ─────────────────── */}
          {tab === 'notifs' && (
            <>
              <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Notification Settings</h2>
              <div style={{ background: 'var(--bg-secondary)', borderRadius: 8, padding: '1.25rem' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '.9rem', marginBottom: '1rem' }}>
                  Push notifications are sent via Firebase Cloud Messaging.
                  Make sure you've allowed browser notifications.
                </p>
                <button
                  className="btn btn-outline"
                  onClick={() => Notification.requestPermission().then(p =>
                    toast.success(p === 'granted' ? 'Notifications enabled!' : 'Permission denied.')
                  )}
                >
                  <Bell size={16} /> Enable Browser Notifications
                </button>

                <div style={{ marginTop: '1.25rem', padding: '1rem',
                               background: 'var(--bg-accent)', borderRadius: 8 }}>
                  <div style={{ fontWeight: 600, marginBottom: '.5rem' }}>Do Not Disturb</div>
                  <p style={{ fontSize: '.875rem', color: 'var(--text-muted)' }}>
                    When your status is set to <strong>Do Not Disturb</strong>, push notifications
                    will be suppressed even if you have a valid FCM token.
                  </p>
                </div>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}
