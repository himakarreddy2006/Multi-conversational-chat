import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

// ── Register ─────────────────────────────────────────────
export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', username: '', display_name: '', password: '', password2: '' });
  const [busy, setBusy] = useState(false);

  const handle = async e => {
    e.preventDefault();
    if (form.password !== form.password2) { toast.error('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await authAPI.register(form);
      localStorage.setItem('pending_email', form.email);
      toast.success('Account created! Check your email for the OTP.');
      navigate('/verify-email');
    } catch (err) {
      const errors = err.response?.data;
      const msg = errors ? Object.values(errors).flat().join(' ') : 'Registration failed.';
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const set = key => e => setForm(p => ({ ...p, [key]: e.target.value }));

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Create an account</h1>
        <form onSubmit={handle}>
          <div className="form-group">
            <label>Email</label>
            <input className="form-input" type="email" required autoFocus value={form.email} onChange={set('email')} />
          </div>
          <div className="form-group">
            <label>Username</label>
            <input className="form-input" required value={form.username} onChange={set('username')} />
          </div>
          <div className="form-group">
            <label>Display Name (optional)</label>
            <input className="form-input" value={form.display_name} onChange={set('display_name')} />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input className="form-input" type="password" required value={form.password} onChange={set('password')} />
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input className="form-input" type="password" required value={form.password2} onChange={set('password2')} />
          </div>
          <button className="btn btn-brand" style={{ width: '100%' }} disabled={busy}>
            {busy ? 'Creating account…' : 'Continue'}
          </button>
        </form>
        <div className="auth-footer" style={{ marginTop: '.75rem' }}>
          Already have an account? <Link to="/login" className="auth-link">Log In</Link>
        </div>
      </div>
    </div>
  );
}

// ── Verify OTP ───────────────────────────────────────────
export function VerifyEmailPage() {
  const navigate = useNavigate();
  const email    = localStorage.getItem('pending_email') || '';
  const [otp, setOTP] = useState('');
  const [busy, setBusy] = useState(false);

  const handle = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await authAPI.verifyEmail({ email, otp });
      localStorage.setItem('access_token',  data.access);
      localStorage.setItem('refresh_token', data.refresh);
      localStorage.removeItem('pending_email');
      toast.success('Email verified! Welcome 🎉');
      navigate('/app');
    } catch {
      toast.error('Invalid or expired OTP.');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      await authAPI.forgotPassword({ email });   // repurpose endpoint pattern
      toast.success('OTP resent!');
    } catch {
      toast.error('Could not resend OTP.');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Verify your email</h1>
        <p className="subtitle">We sent a 6-digit code to <strong>{email}</strong></p>
        <form onSubmit={handle}>
          <div className="form-group">
            <label>OTP Code</label>
            <input
              className="form-input" required autoFocus
              style={{ textAlign: 'center', fontSize: '2rem', letterSpacing: '.5rem', fontWeight: 700 }}
              maxLength={6} inputMode="numeric" value={otp}
              onChange={e => setOTP(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </div>
          <button className="btn btn-brand" style={{ width: '100%' }} disabled={busy || otp.length < 6}>
            {busy ? 'Verifying…' : 'Verify'}
          </button>
        </form>
        <div className="auth-footer">
          Didn't receive it? <button onClick={resend} className="auth-link" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>Resend OTP</button>
        </div>
      </div>
    </div>
  );
}

// ── Forgot Password ──────────────────────────────────────
export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [busy,  setBusy]  = useState(false);

  const handle = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      await authAPI.forgotPassword({ email });
      localStorage.setItem('reset_email', email);
      toast.success('OTP sent! Check your email.');
      navigate('/reset-password');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Email not found.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Forgot Password?</h1>
        <p className="subtitle">We'll send a reset code to your email.</p>
        <form onSubmit={handle}>
          <div className="form-group">
            <label>Email</label>
            <input className="form-input" type="email" required autoFocus
              value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <button className="btn btn-brand" style={{ width: '100%' }} disabled={busy}>
            {busy ? 'Sending…' : 'Send Reset Code'}
          </button>
        </form>
        <div className="auth-footer"><Link to="/login" className="auth-link">Back to Login</Link></div>
      </div>
    </div>
  );
}

// ── Reset Password ───────────────────────────────────────
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const email    = localStorage.getItem('reset_email') || '';
  const [form, setForm] = useState({ otp: '', new_password: '', confirm: '' });
  const [busy, setBusy] = useState(false);

  const handle = async e => {
    e.preventDefault();
    if (form.new_password !== form.confirm) { toast.error('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await authAPI.resetPassword({ email, otp: form.otp, new_password: form.new_password });
      localStorage.removeItem('reset_email');
      toast.success('Password reset! Please log in.');
      navigate('/login');
    } catch {
      toast.error('Invalid or expired OTP.');
    } finally {
      setBusy(false);
    }
  };

  const set = key => e => setForm(p => ({ ...p, [key]: e.target.value }));

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Reset Password</h1>
        <p className="subtitle">Enter the OTP sent to <strong>{email}</strong></p>
        <form onSubmit={handle}>
          <div className="form-group">
            <label>OTP Code</label>
            <input className="form-input" required autoFocus maxLength={6} inputMode="numeric"
              style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '.4rem', fontWeight: 700 }}
              value={form.otp} onChange={e => setForm(p => ({ ...p, otp: e.target.value.replace(/\D/g,'').slice(0,6) }))} />
          </div>
          <div className="form-group">
            <label>New Password</label>
            <input className="form-input" type="password" required value={form.new_password} onChange={set('new_password')} />
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input className="form-input" type="password" required value={form.confirm} onChange={set('confirm')} />
          </div>
          <button className="btn btn-brand" style={{ width: '100%' }} disabled={busy}>
            {busy ? 'Resetting…' : 'Reset Password'}
          </button>
        </form>
        <div className="auth-footer"><Link to="/login" className="auth-link">Back to Login</Link></div>
      </div>
    </div>
  );
}
