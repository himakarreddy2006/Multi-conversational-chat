import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const api = axios.create({ baseURL: BASE_URL, withCredentials: true });

// Attach JWT token to every request
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('access_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Auto-refresh token on 401
api.interceptors.response.use(
  res => res,
  async err => {
    const orig = err.config;
    if (err.response?.status === 401 && !orig._retry) {
      orig._retry = true;
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        try {
          const { data } = await axios.post(`${BASE_URL}/auth/token/refresh/`, { refresh });
          localStorage.setItem('access_token', data.access);
          orig.headers.Authorization = `Bearer ${data.access}`;
          return api(orig);
        } catch {
          localStorage.clear();
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────
export const authAPI = {
  register:       d => api.post('/auth/register/', d),
  verifyEmail:    d => api.post('/auth/verify-email/', d),
  login:          d => api.post('/auth/login/', d),
  logout:         d => api.post('/auth/logout/', d),
  forgotPassword: d => api.post('/auth/forgot-password/', d),
  resetPassword:  d => api.post('/auth/reset-password/', d),
  getProfile:     ()=> api.get('/auth/profile/'),
  updateProfile:  d => api.put('/auth/profile/', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: d => api.post('/auth/change-password/', d),
  updateStatus:   d => api.post('/auth/status/', d),
  updateFCMToken: d => api.post('/auth/fcm-token/', d),
  searchUsers:    q => api.get(`/auth/search/?q=${q}`),
};

// ── Servers ───────────────────────────────────────────────
export const serverAPI = {
  list:       ()   => api.get('/chat/servers/'),
  listPublic: q    => api.get(`/chat/servers/public/?q=${q||''}`),
  create:     d    => api.post('/chat/servers/', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  get:        id   => api.get(`/chat/servers/${id}/`),
  update:     (id,d)=> api.patch(`/chat/servers/${id}/`, d),
  delete:     id   => api.delete(`/chat/servers/${id}/`),
  members:    id   => api.get(`/chat/servers/${id}/members/`),
  join:       code => api.post(`/chat/servers/join/${code}/`),
  leave:      id   => api.post(`/chat/servers/${id}/leave/`),
};

// ── Channels ──────────────────────────────────────────────
export const channelAPI = {
  list:   serverId => api.get(`/chat/servers/${serverId}/channels/`),
  create: (serverId, d) => api.post(`/chat/servers/${serverId}/channels/`, d),
  update: (id, d)  => api.patch(`/chat/channels/${id}/`, d),
  delete: id       => api.delete(`/chat/channels/${id}/`),
  messages: (id, params) => api.get(`/chat/channels/${id}/messages/`, { params }),
  send:   (id, d)  => api.post(`/chat/channels/${id}/send/`, d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  pinned: id       => api.get(`/chat/channels/${id}/pinned/`),
};

// ── Messages ──────────────────────────────────────────────
export const messageAPI = {
  edit:   (id, d) => api.patch(`/chat/messages/${id}/`, d),
  delete: id      => api.delete(`/chat/messages/${id}/`),
  pin:    id      => api.post(`/chat/messages/${id}/pin/`),
  unpin:  id      => api.delete(`/chat/messages/${id}/pin/`),
};

// ── DMs ───────────────────────────────────────────────────
export const dmAPI = {
  list:     ()       => api.get('/chat/dm/'),
  create:   d        => api.post('/chat/dm/create/', d),
  messages: (id, p)  => api.get(`/chat/dm/${id}/messages/`, { params: p }),
  send:     (id, d)  => api.post(`/chat/dm/${id}/send/`, d, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

// ── Notifications ─────────────────────────────────────────
export const notifAPI = {
  list:       () => api.get('/notifications/'),
  markRead:   () => api.post('/notifications/read-all/'),
  unread:     () => api.get('/notifications/unread/'),
};

export default api;
