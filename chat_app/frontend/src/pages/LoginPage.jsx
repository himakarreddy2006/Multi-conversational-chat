import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const handle = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(form.email, form.password);
      navigate('/app');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Welcome back!</h1>
        <p className="subtitle">We're so excited to see you again!</p>

        <form onSubmit={handle}>
          <div className="form-group">
            <label>Email</label>
            <input className="form-input" type="email" required autoFocus
              value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>
              Password &nbsp;
              <Link to="/forgot-password" className="auth-link" style={{ textTransform: 'none', fontWeight: 400 }}>
                Forgot your password?
              </Link>
            </label>
            <input className="form-input" type="password" required
              value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
          </div>
          <button className="btn btn-brand" style={{ width: '100%', marginTop: '.25rem' }} disabled={busy}>
            {busy ? 'Logging in…' : 'Log In'}
          </button>
        </form>

        <div className="auth-footer">
          Need an account? <Link to="/register" className="auth-link">Register</Link>
        </div>

        <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
          <a href="/accounts/google/login/" className="btn btn-outline" style={{ width: '100%' }}>
            <img src="https://www.google.com/favicon.ico" alt="" width={16} />
            Continue with Google
          </a>
        </div>
      </div>
    </div>
  );
}
