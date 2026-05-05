# 📺 Evening Live Pro — Backend API

> Scalable real-time live streaming platform backend. Built for 100K+ concurrent users.

---

## Tech Stack

| Component | Technology |
|---|---|
| Runtime | Node.js 20 + TypeScript |
| Framework | Express.js |
| Realtime | Socket.io 4 + Redis Adapter |
| Streaming | Nginx RTMP + FFmpeg → HLS |
| Database | MongoDB 7 (Mongoose ODM) |
| Cache / PubSub | Redis 7 (ioredis) |
| Auth | JWT (Access + Refresh Tokens) |
| Payment | Stripe (Coin Purchase) |
| Process Mgr | PM2 Cluster Mode |
| Docs | Swagger / OpenAPI 3 |
| CI/CD | GitHub Actions → SSH Deploy |
| Container | Docker + Docker Compose |

---

##  Quick Start (Local Dev)

### 1. Prerequisites
- Node.js 20+, Docker & Docker Compose

### 2. Clone & Install

```bash
git clone <your-repo-url>
cd evening-live-pro
npm install
cp .env.example .env
# Edit .env with your values
```

### 3. Start Infrastructure

```bash
docker-compose up -d mongodb redis nginx-rtmp
```

### 4. Run Dev Server

```bash
npm run dev
```

**API:** `http://localhost:5000/api/v1`  
**Swagger:** `http://localhost:5000/api/docs`  
**RTMP:** `rtmp://localhost:1935/live`  
**HLS:** `http://localhost:8080/hls/<streamKey>.m3u8`

---

## 🐳 Full Docker Stack

```bash
docker-compose up --build
```

---

## 📡 Streaming Flow

### Streamer → Publish

```
Mobile/OBS  →  RTMP: rtmp://host:1935/live/<streamKey>
                      ↓
             Nginx RTMP validates via API callback
                      ↓
             FFmpeg converts to HLS segments
                      ↓
             /tmp/hls/<streamKey>.m3u8
```

### Viewer → Watch

```
GET http://host:8080/hls/<streamKey>.m3u8
     ↓
HLS Player (Video.js / HLS.js)
```

---

## 🔌 API Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | ❌ | Register new user |
| POST | `/auth/login` | ❌ | Login, get JWT |
| POST | `/auth/refresh` | ❌ | Refresh access token |
| POST | `/auth/logout` | ✅ | Logout (blacklist token) |
| GET | `/auth/me` | ✅ | Get current user |
| PATCH | `/auth/me` | ✅ | Update profile |
| POST | `/auth/upgrade-to-streamer` | ✅ | Get stream key |
| POST | `/streams/start` | Streamer | Start live stream |
| POST | `/streams/stop` | Streamer | End stream |
| GET | `/streams` | ❌ | List live streams |
| GET | `/streams/:id` | ❌ | Stream details |
| GET | `/streams/me/history` | ✅ | Past streams |
| GET | `/gifts/catalog` | ❌ | Available gifts |
| POST | `/gifts/send` | ✅ | Send gift (deducts coins) |
| GET | `/gifts/leaderboard/:streamId` | ❌ | Top gifters |
| GET | `/wallet` | ✅ | Wallet balance |
| GET | `/wallet/packages` | ✅ | Coin packages |
| GET | `/wallet/transactions` | ✅ | Tx history |
| POST | `/wallet/add-coins` | ✅ | Add coins (dev) |
| GET | `/admin/dashboard` | Admin | Stats overview |
| GET | `/admin/users` | Admin | User management |
| POST | `/admin/users/:id/ban` | Admin | Ban user |
| GET | `/admin/streams` | Admin | All streams |

---

## 🔌 WebSocket Events

Connect: `ws://host` with `{ auth: { token: "<accessToken>" } }`

### Emit (Client → Server)

| Event | Payload | Description |
|---|---|---|
| `join_room` | `{ streamId }` | Join a stream room |
| `leave_room` | — | Leave current room |
| `send_message` | `{ message }` | Send chat message |
| `reaction` | `{ emoji }` | Send emoji reaction |
| `gift_send` | `{ giftId, receiverId, quantity }` | Send a gift |

### Listen (Server → Client)

| Event | Description |
|---|---|
| `joined_room` | Joined successfully, includes `viewerCount` |
| `user_joined` | Another user joined |
| `user_left` | User left/disconnected |
| `chat_message` | New message (type: text/gift/join/leave) |
| `gift_received` | Gift animation data for all viewers |
| `reaction` | Emoji reaction |
| `wallet_update` | Your coin balance changed |
| `error` | Error from server |

---

## 🔐 Roles

| Role | Capabilities |
|---|---|
| `user` | View streams, chat, send gifts |
| `streamer` | All user + start/stop streams |
| `admin` | All + ban users, manage platform |

---

##  Performance & Scaling

| Strategy | Details |
|---|---|
| PM2 Cluster | All CPU cores used |
| Redis Adapter | Socket.IO scales across instances |
| Nginx LB | ip_hash for WebSocket stickiness |
| MongoDB Indexes | All query fields indexed |
| Redis Cache | Viewer counts, live stream lists |
| Horizontal Scaling | Add instances behind load balancer |

---

##  Scripts

```bash
npm run dev          # Hot-reload development
npm run build        # TypeScript compile
npm run start        # Production
npm run start:pm2    # PM2 cluster mode
bash scripts/setup-server.sh  # Full server provisioning
```

---

##  Project Structure

```
src/
├── modules/
│   ├── auth/       # Register, Login, JWT, roles
│   ├── stream/     # RTMP integration, HLS, viewer tracking
│   ├── chat/       # (via WebSocket gateway)
│   ├── gift/       # Gift catalog, transactions, leaderboard
│   ├── wallet/     # Coin balance, packages, transactions
│   └── admin/      # Dashboard, ban/unban, moderation
├── sockets/
│   └── chat.gateway.ts    # Full Socket.io event handler
├── services/
│   ├── redis.service.ts   # Redis: cache, pub/sub, viewers
│   └── database.service.ts # MongoDB connection
├── middleware/     # Auth, rate limit, error, validation
├── utils/          # Logger, response helpers, JWT, stream key
├── config/         # App config, Swagger
├── types/          # TypeScript interfaces
├── app.ts          # Express app
└── server.ts       # HTTP + Socket.IO bootstrap
nginx/
└── nginx.conf      # RTMP + Load balancer config
docker-compose.yml  # Full dev stack
Dockerfile          # Production image
ecosystem.config.js # PM2 cluster config
```
