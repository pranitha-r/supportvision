# SupportVision

> Real-time video support platform for customer support teams — built on a self-hosted **Mediasoup SFU** (no Twilio/Agora/Daily/Vonage).

SupportVision lets a support **agent** spin up a video session, share a secure invite link, and talk to a **customer** over WebRTC video/audio with live chat, file sharing, and server-side recording. An **admin** can monitor live sessions, view analytics, and force-end calls. All media is routed through your own Mediasoup Selective Forwarding Unit — there is **no peer-to-peer** path and **no third-party video API**.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started (Docker)](#getting-started-docker)
- [Getting started (local dev)](#getting-started-local-dev)
- [Environment variables](#environment-variables)
- [Demo accounts](#demo-accounts)
- [Documentation](#documentation)
- [How the video pipeline works](#how-the-video-pipeline-works)
- [Reconnection logic](#reconnection-logic)
- [Security](#security)

---

## Features

| Area | Capabilities |
| --- | --- |
| **Auth** | JWT login/register, 3 roles (Agent, Customer, Admin), role-based route guards |
| **Sessions** | Create session, unique invite token + shareable URL, active/previous lists, join, end |
| **Video/Audio** | WebRTC via Mediasoup SFU, camera toggle, mic mute, leave, participant status |
| **Chat** | Real-time messages, typing indicators, timestamps, persisted history |
| **Files** | Upload PDF/DOCX/PNG/JPG during a call, share in chat, download later |
| **Recording** | Agent start/stop, server-side ffmpeg muxing, status (Recording → Processing → Ready), download |
| **Reconnection** | 60s grace window, automatic media/chat restore, mark-as-left on timeout |
| **Admin** | Live sessions, analytics (active/completed/avg duration), force-end, event logs |
| **UX** | Tailwind UI, dark mode, responsive, toast notifications, loading & error states |

## Tech stack

**Frontend:** React + TypeScript, Vite, Tailwind CSS, React Router, Zustand, Axios, Socket.IO client, mediasoup-client
**Backend:** Node.js, Express, Socket.IO, Mediasoup (SFU), JWT, Multer, ffmpeg (recording)
**Database:** MongoDB + Mongoose
**Storage:** Local filesystem (uploads + recordings)
**DevOps:** Docker, docker-compose

## Architecture

```mermaid
flowchart TB
    subgraph Client["🖥️ Browser (React + TS)"]
        UI["Pages & Components"]
        MSC["mediasoup-client<br/>(send/recv transports)"]
        SIOC["Socket.IO client"]
        AX["Axios (REST)"]
    end

    subgraph Server["⚙️ Node.js Backend"]
        API["Express REST API<br/>auth · sessions · messages · files · recordings · admin"]
        SIG["Socket.IO signaling<br/>chat · typing · reconnection"]
        SFU["Mediasoup SFU<br/>Workers → Routers → Transports"]
        REC["Recorder<br/>PlainTransport → ffmpeg"]
    end

    DB[("MongoDB<br/>users · sessions · messages<br/>files · recordings · events")]
    FS[["Local storage<br/>uploads/ · recordings/"]]

    AX -->|HTTPS /api| API
    SIOC <-->|WebSocket| SIG
    MSC <==>|"WebRTC media (RTP/SRTP)"| SFU
    API --> DB
    SIG --> DB
    API --> FS
    REC --> FS
    SFU --> REC
    SIG -.->|create/route| SFU
```

```mermaid
sequenceDiagram
    actor Agent
    actor Customer
    participant API as REST API
    participant SIG as Socket.IO
    participant SFU as Mediasoup SFU

    Agent->>API: POST /api/sessions (create)
    API-->>Agent: inviteToken + inviteUrl
    Agent->>Customer: shares invite link
    Customer->>API: GET /api/sessions/token/:token (validate)
    Customer->>API: POST /api/sessions/join
    par Both join the media room
        Agent->>SIG: joinRoom → rtpCapabilities
        Customer->>SIG: joinRoom → rtpCapabilities
    end
    Agent->>SFU: produce(audio,video)
    Customer->>SFU: consume(agent producers)
    Customer->>SFU: produce(audio,video)
    Agent->>SFU: consume(customer producers)
    Note over Agent,Customer: All media flows through the SFU (no P2P)
    Agent->>API: POST /api/recordings/start
    SFU->>SFU: PlainTransport → ffmpeg → recording.webm
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full component breakdown.

## Project structure

```
supportvision/
├── backend/                 # Node + Express + Mediasoup + Socket.IO
│   ├── src/
│   │   ├── config/          # env + Mongo connection
│   │   ├── controllers/     # REST handlers
│   │   ├── routes/          # Express routers
│   │   ├── middleware/      # auth, validation, upload, error handling
│   │   ├── models/          # Mongoose schemas
│   │   ├── services/        # session / message / file / recording / event logic
│   │   ├── sockets/         # Socket.IO signaling + auth
│   │   ├── mediasoup/       # workers, rooms, transports, recorder
│   │   ├── uploads/         # local files + recordings (runtime)
│   │   └── utils/           # jwt, logger, errors, validators, seed
│   └── Dockerfile
├── frontend/                # React + TS + Tailwind
│   ├── src/
│   │   ├── components/      # UI + call components
│   │   ├── pages/           # Login, Dashboards, Join, Video Room, History, Recordings
│   │   ├── hooks/           # useCallRoom (WebRTC), useChat
│   │   ├── services/        # api, socket, mediasoupClient, domain services
│   │   ├── store/           # Zustand stores (auth, theme, session)
│   │   ├── contexts/        # AuthContext
│   │   ├── layouts/         # DashboardLayout
│   │   ├── routes/          # ProtectedRoute
│   │   ├── types/           # shared TS types
│   │   └── utils/           # formatters
│   ├── Dockerfile
│   └── nginx.conf
├── docs/                    # API, socket, database, architecture docs
└── docker-compose.yml
```

## Getting started (Docker)

The fastest way to run the whole stack (MongoDB + API + UI):

```bash
cp .env.example .env          # adjust secrets / MEDIASOUP_ANNOUNCED_IP if needed
docker compose up --build
```

- Frontend: <http://localhost:8080>
- API: <http://localhost:4000>
- MongoDB: `localhost:27017`

Seed demo users (after the stack is up):

```bash
docker compose exec backend node dist/utils/seed.js
```

> **WebRTC note:** for calls across different machines, set `MEDIASOUP_ANNOUNCED_IP` in `.env` to the host's LAN/public IP. `127.0.0.1` only works for same-machine testing.

## Getting started (local dev)

**Prerequisites:** Node 20+, MongoDB running locally (or `docker run -d -p 27017:27017 mongo:7`), `ffmpeg` on PATH (for recording), Python 3 + build tools (for compiling the mediasoup worker on `npm install`).

### Backend

```bash
cd backend
cp .env.example .env          # set JWT_SECRET etc.
npm install                   # compiles the native mediasoup worker (takes a few min)
npm run seed                  # create demo users
npm run dev                   # http://localhost:4000
```

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

## Environment variables

### Backend (`backend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `4000` | API/Socket.IO port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `MONGO_URI` | `mongodb://localhost:27017/supportvision` | MongoDB connection string |
| `JWT_SECRET` | — | **Required.** Secret for signing JWTs |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `UPLOAD_DIR` | `src/uploads` | Where files/recordings are stored |
| `MAX_FILE_SIZE_MB` | `25` | Upload size limit |
| `MEDIASOUP_ANNOUNCED_IP` | `127.0.0.1` | Public IP the SFU advertises |
| `MEDIASOUP_LISTEN_IP` | `0.0.0.0` | Interface the SFU binds to |
| `MEDIASOUP_MIN_PORT` / `MEDIASOUP_MAX_PORT` | `40000` / `49999` | RTC media port range |
| `MEDIASOUP_NUM_WORKERS` | CPU cores | Number of mediasoup workers |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:4000` | Backend REST base URL |
| `VITE_SOCKET_URL` | `VITE_API_URL` | Socket.IO server URL |

## Demo Link
https://user:e98b7519dd65058a8941d6600203edb1@7576bc448a26-tunnel-vpziglxd.devinapps.com/login


## Demo accounts

After running the seed script:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@supportvision.dev` | `Password123` |
| Agent | `agent@supportvision.dev` | `Password123` |
| Customer | `customer@supportvision.dev` | `Password123` |

## Documentation

- [API reference](docs/API.md) — every REST endpoint with request/response examples
- [Socket events](docs/SOCKET_EVENTS.md) — signaling + chat event contract
- [Database schema](docs/DATABASE.md) — collections, fields, relationships
- [Architecture](docs/ARCHITECTURE.md) — component & media pipeline deep-dive

## How the video pipeline works

1. Both participants connect to Socket.IO and `joinRoom`. The server lazily creates a **Mediasoup Router** for the session and returns its `rtpCapabilities`.
2. Each client loads a mediasoup-client **Device**, then creates a **send** and **recv** `WebRtcTransport` (negotiated over Socket.IO).
3. Clients **produce** their mic + camera tracks to the SFU.
4. The SFU notifies other peers via `newProducer`; each peer **consumes** the remote producers.
5. Media (RTP/SRTP) flows browser → SFU → browser. The server can also attach a **PlainTransport** that pipes RTP into **ffmpeg** to record the call to a `.webm` file.

## Reconnection logic

If a participant's socket drops, the server keeps their session/media room alive for **60 seconds**. On reconnect within the window, transports are re-created and media/chat are restored. If the window elapses, the participant is marked **left** and the room is closed once empty.

## Security

- JWT validation on every protected REST route and Socket.IO connection
- Role-based authorization (`authorize(...roles)` middleware)
- Invite-token validation before a customer can join
- File-upload validation (MIME + extension allow-list, size limit)
- Input validation with Zod, `helmet`, CORS allow-list, and rate limiting

---

Built for a hackathon final submission. Contributions and ideas welcome.
