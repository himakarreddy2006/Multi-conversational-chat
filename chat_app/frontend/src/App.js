import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useNotifications } from './hooks/useNotifications';
import './styles/global.css';

import LoginPage   from './pages/LoginPage';
import AppPage     from './pages/AppPage';
import ProfilePage from './pages/ProfilePage';
import { RegisterPage, VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage } from './pages/AuthPages';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display:'flex',alignItems:'center',justifyContent:'center',
      height:'100vh',color:'var(--text-muted)',background:'var(--bg-primary)' }}>
      Loading…
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/app" replace /> : children;
}

function AppWithNotifs() {
  const { user } = useAuth();
  useNotifications(user);
  return (
    <Routes>
      <Route path="/login"           element={<GuestRoute><LoginPage /></GuestRoute>} />
      <Route path="/register"        element={<GuestRoute><RegisterPage /></GuestRoute>} />
      <Route path="/verify-email"    element={<GuestRoute><VerifyEmailPage /></GuestRoute>} />
      <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
      <Route path="/reset-password"  element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />
      <Route path="/app"             element={<ProtectedRoute><AppPage /></ProtectedRoute>} />
      <Route path="/profile"         element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="*"                element={<Navigate to="/app" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppWithNotifs />
        <Toaster
          position="bottom-right"
          toastOptions={{
            className: 'toast',
            style: { background:'var(--bg-secondary)', color:'var(--text-primary)', border:'1px solid var(--border)' },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}
