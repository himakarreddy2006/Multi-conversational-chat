# 💬 Discord Clone — Real-Time Chat App

Django Channels · Redis · DRF · React · Firebase · Amazon RDS

---

## 📁 Complete File Structure

```
chat_app/
│
├── docker-compose.yml
│
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   ├── manage.py
│   │
│   ├── chat_project/          # Django project config
│   │   ├── settings.py        # DB, Redis, JWT, FCM, SMTP, CORS
│   │   ├── urls.py            # Root URL router
│   │   ├── asgi.py            # WebSocket entry point (Daphne)
│   │   ├── wsgi.py
│   │   └── celery.py          # Celery + Redis broker
│   │
│   ├── accounts/              # Auth app (reused from auth project)
│   │   ├── models.py          # CustomUser + OTPCode
│   │   ├── serializers.py
│   │   ├── views.py           # Register, Login, OTP, Profile, Status
│   │   ├── urls.py
│   │   ├── admin.py
│   │   └── utils.py           # OTP email helper
│   │
│   ├── chats/                 # Core chat app
│   │   ├── models.py          # Server, Channel, DM, Message, Attachment, Reaction
│   │   ├── consumers.py       # WebSocket consumer (send/edit/delete/react/typing/read)
│   │   ├── middleware.py      # JWT auth for WebSocket connections
│   │   ├── routing.py         # ws/channel/<id>/ and ws/dm/<id>/
│   │   ├── serializers.py
│   │   ├── views.py           # REST APIs for servers, channels, messages, DMs
│   │   ├── urls.py
│   │   ├── permissions.py
│   │   └── admin.py
│   │
│   └── notifications/         # Push notification app
│       ├── models.py          # PushNotification
│       ├── fcm.py             # Firebase Cloud Messaging HTTP API
│       ├── tasks.py           # Celery task — send_push_notification_task
│       ├── views.py           # List / mark-read / unread-count
│       ├── urls.py
│       └── admin.py
│
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── .env.example
    ├── firebase-messaging-sw.js   # Background push handler (service worker)
    ├── public/
    │   └── index.html
    └── src/
        ├── App.js                 # Routing (BrowserRouter + auth guards)
        ├── index.js
        │
        ├── styles/
        │   └── global.css         # Full Discord dark-theme CSS
        │
        ├── context/
        │   ├── AuthContext.js     # User auth state, login/logout
        │   └── WebSocketContext.js # WS connection, messages, typing, presence
        │
        ├── hooks/
        │   ├── useWebSocket.js    # send/edit/delete/react/typing/markRead
        │   ├── useNotifications.js # FCM setup, foreground messages
        │   └── useOnlineStatus.js  # Auto idle/online on visibility/mouse
        │
        ├── services/
        │   ├── api.js             # Axios + JWT interceptor + all API calls
        │   └── websocket.js       # WebSocketService class (reconnect, events)
        │
        ├── pages/
        │   ├── AppPage.jsx        # Main Discord layout (servers, channels, chat)
        │   ├── LoginPage.jsx
        │   ├── AuthPages.jsx      # Register, VerifyEmail, ForgotPw, ResetPw
        │   └── ProfilePage.jsx    # Account settings (avatar, status, password)
        │
        └── components/
            ├── ChatRoom/
            │   ├── ChatRoom.jsx           # Main chat + WS provider wrapper
            │   ├── ServerSettingsModal.jsx # Rename/invite/delete server
            │   ├── AddChannelModal.jsx     # Create text/voice channel
            │   └── NewDMModal.jsx          # Start DM / group DM
            ├── MessageList/
            │   └── MessageList.jsx        # Message groups, reactions, edit, delete
            ├── MessageInput/
            │   └── MessageInput.jsx       # Textarea, emoji picker, file attach, reply
            ├── FileUpload/
            │   └── FileUpload.jsx         # Drag-and-drop file picker
            ├── TypingIndicator/
            │   └── TypingIndicator.jsx    # "Alice is typing…" with dots
            └── UserStatus/
                ├── Avatar.jsx             # Avatar with status dot
                └── UserStatusBadge.jsx    # Inline status dot + tooltip
```

---

## ⚡ Quick Start

### 1. Backend setup
```bash
cd backend
python -m venv env
env\Scripts\activate          # Windows
# source env/bin/activate     # Mac/Linux

pip install -r requirements.txt
cp .env.example .env          # fill in your values
python manage.py makemigrations accounts chats notifications
python manage.py migrate
python manage.py createsuperuser
```

### 2. Start Redis (required for WebSockets + Celery)
```bash
# Windows — download Redis from https://github.com/tporadowski/redis/releases
redis-server

# Mac
brew install redis && redis-server

# Or use Docker
docker run -p 6379:6379 redis:7-alpine
```

### 3. Start the backend (Daphne — handles both HTTP and WebSocket)
```bash
daphne -b 127.0.0.1 -p 8000 chat_project.asgi:application
```

### 4. Start Celery worker (push notifications)
```bash
celery -A chat_project worker -l info
```

### 5. Frontend setup
```bash
cd frontend
cp .env.example .env          # fill in Firebase keys
npm install
npm start
```
Visit: **http://localhost:3000**

---

## 🗄️ Environment Variables

### Backend `.env`
| Variable | Description |
|----------|-------------|
| `SECRET_KEY` | Django secret key |
| `DB_HOST` | Amazon RDS endpoint |
| `DB_NAME / DB_USER / DB_PASSWORD` | RDS credentials |
| `REDIS_URL` | `redis://127.0.0.1:6379` or ElastiCache URL |
| `EMAIL_HOST_USER` | Gmail address |
| `EMAIL_HOST_PASSWORD` | Gmail App Password |
| `GOOGLE_CLIENT_ID/SECRET` | Google OAuth credentials |
| `FCM_SERVER_KEY` | Firebase server key |

### Frontend `.env`
| Variable | Description |
|----------|-------------|
| `REACT_APP_API_URL` | `http://localhost:8000/api` |
| `REACT_APP_WS_URL`  | `ws://localhost:8000` |
| `REACT_APP_FIREBASE_*` | All Firebase config values |

---

## 🌐 API Reference

### Auth  (`/api/auth/`)
| Method | URL | Description |
|--------|-----|-------------|
| POST | `/register/` | Create account |
| POST | `/verify-email/` | Verify OTP after register |
| POST | `/login/` | Get JWT tokens |
| POST | `/logout/` | Blacklist refresh token |
| POST | `/forgot-password/` | Send reset OTP |
| POST | `/reset-password/` | Reset with OTP |
| GET/PUT | `/profile/` | View / update profile |
| POST | `/status/` | Update online status |
| POST | `/fcm-token/` | Register push token |
| GET | `/search/?q=` | Search users |

### Chat  (`/api/chat/`)
| Method | URL | Description |
|--------|-----|-------------|
| GET/POST | `/servers/` | List my servers / create |
| GET | `/servers/public/` | Browse public servers |
| POST | `/servers/join/<code>/` | Join by invite code |
| POST | `/servers/<id>/leave/` | Leave server |
| GET | `/servers/<id>/members/` | Member list |
| GET/POST | `/servers/<id>/channels/` | List / create channels |
| GET | `/channels/<id>/messages/` | Paginated messages |
| POST | `/channels/<id>/send/` | Send message + files |
| PATCH/DELETE | `/messages/<id>/` | Edit / delete |
| GET/POST | `/dm/` / `/dm/create/` | List DMs / start DM |
| GET | `/dm/<id>/messages/` | DM history |

### WebSocket  (`ws://`)
| URL | Description |
|-----|-------------|
| `ws/channel/<uuid>/?token=<jwt>` | Server channel |
| `ws/dm/<uuid>/?token=<jwt>` | Direct message room |

**Events sent to server:**
```json
{ "type": "message.send",   "content": "Hello!", "reply_to": null }
{ "type": "message.edit",   "message_id": "...", "content": "Updated" }
{ "type": "message.delete", "message_id": "..." }
{ "type": "message.reaction", "message_id": "...", "emoji": "👍", "action": "add" }
{ "type": "typing.start" }
{ "type": "typing.stop" }
{ "type": "read.update", "message_id": "..." }
```

**Events received from server:**
```json
{ "type": "message.new",     "message": { ... } }
{ "type": "message.edited",  "message": { ... } }
{ "type": "message.deleted", "message_id": "..." }
{ "type": "reaction.update", "emoji": "👍", "action": "add", "user_id": 1 }
{ "type": "typing",          "user_id": 1, "username": "alice", "typing": true }
{ "type": "presence",        "user_id": 1, "status": "online" }
{ "type": "read.receipt",    "user_id": 1, "message_id": "..." }
```

---

## 🐳 Docker (all-in-one)

```bash
# Copy both .env files first
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

docker-compose up --build
```

| Service | Port |
|---------|------|
| Frontend (React) | 3000 |
| Backend (Daphne) | 8000 |
| Redis | 6379 |

---

## 🚀 Features Checklist

- [x] Email/password signup with OTP verification
- [x] Google OAuth login
- [x] JWT authentication (access + refresh tokens)
- [x] Forgot password with Gmail OTP
- [x] Discord-like server & channel system
- [x] One-on-one and group direct messages
- [x] Real-time messaging via WebSockets
- [x] Typing indicators
- [x] Online / idle / DND / offline status
- [x] Message edit & delete
- [x] Emoji reactions
- [x] Reply to messages (thread-style)
- [x] File & image attachments
- [x] Read receipts
- [x] Message search
- [x] Pinned messages
- [x] Push notifications (FCM)
- [x] Amazon RDS (PostgreSQL) database
- [x] Redis for WebSocket channel layer + Celery broker
- [x] Celery for async push notifications
- [x] Profile page (avatar, bio, status, password)
- [x] Auto-idle on inactivity
- [x] Server invite links
- [x] Server settings (rename, invite, delete)
- [x] Create & join servers
- [x] Create text/voice channels
- [x] Member list with online status
- [x] Docker Compose setup
