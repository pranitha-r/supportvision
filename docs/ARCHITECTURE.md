# SupportVision — Architecture

SupportVision is a two-project system (separate frontend and backend) backed by
MongoDB, with all real-time media routed through a self-hosted **Mediasoup
SFU**. There is no peer-to-peer media path and no third-party video API.

## High-level components

```mermaid
flowchart LR
    subgraph FE["Frontend — React + TS (Vite)"]
        direction TB
        Pages["Pages\nLogin · Dashboards · Join\nVideo Room · History · Recordings"]
        Hooks["Hooks\nuseCallRoom · useChat"]
        Stores["Zustand stores\nauth · theme · session"]
        Svc["Services\napi · socket · mediasoupClient"]
    end

    subgraph BE["Backend — Node + Express"]
        direction TB
        Rest["REST controllers + routes"]
        Mw["Middleware\nauth · validate · upload · errors"]
        Sock["Socket.IO signaling"]
        MS["Mediasoup layer\nworkers · rooms · transports · recorder"]
        Services["Domain services\nsession · message · file · recording · event"]
    end

    Mongo[("MongoDB")]
    Disk[["Local disk\nuploads/ · recordings/"]]

    Pages --> Hooks --> Svc
    Stores --- Pages
    Svc -->|REST| Rest
    Svc <-->|WebSocket| Sock
    Svc <-->|WebRTC| MS
    Rest --> Services --> Mongo
    Sock --> Services
    Sock --> MS
    Rest --> Disk
    MS --> Disk
```

## Backend layering

| Layer | Responsibility |
| --- | --- |
| **Routes** | Map HTTP verbs/paths to controllers; apply auth + validation middleware. |
| **Controllers** | Parse requests, call services, shape responses (thin). |
| **Services** | Business logic: session lifecycle, messages, files, recording, event logging. |
| **Models** | Mongoose schemas + hooks (password hashing, JSON transforms). |
| **Middleware** | `authenticate`/`authorize` (JWT + RBAC), Zod validation, Multer upload, central error handler. |
| **Sockets** | Real-time signaling, chat, typing, reconnection — authenticated by JWT. |
| **Mediasoup** | Worker pool, per-session Router (Room), WebRTC transports, ffmpeg recorder. |

## Mediasoup topology

```mermaid
flowchart TB
    subgraph WM["WorkerManager (round-robin)"]
        W1["Worker 1"]
        W2["Worker N"]
    end
    subgraph RM["RoomManager"]
        R1["Room A (Router)"]
        R2["Room B (Router)"]
    end
    W1 --> R1
    W2 --> R2

    subgraph RoomA["Room A"]
        P1["Peer: Agent\nsend/recv transports\nproducers/consumers"]
        P2["Peer: Customer\nsend/recv transports\nproducers/consumers"]
        REC["PlainTransport → ffmpeg\n(optional recording)"]
    end
    R1 --- P1
    R1 --- P2
    R1 --- REC
```

- **WorkerManager** spawns N mediasoup workers (one per CPU core by default) and
  hands them out round-robin.
- **RoomManager** lazily creates one **Room** (= mediasoup `Router`) per session.
- Each **Peer** owns a send + recv `WebRtcTransport` and its producers/consumers.
- Recording attaches a `PlainTransport` per track and pipes RTP into **ffmpeg**,
  which muxes a `.webm` to local disk.

## Media flow (no P2P)

```mermaid
flowchart LR
    A["Agent browser"] -- "RTP/SRTP (send)" --> SFU(("Mediasoup SFU"))
    SFU -- "RTP/SRTP (recv)" --> C["Customer browser"]
    C -- "RTP/SRTP (send)" --> SFU
    SFU -- "RTP/SRTP (recv)" --> A
    SFU -. "RTP" .-> FF["ffmpeg recorder"]
    FF --> FILE[["recording.webm"]]
```

Every track is uploaded once to the SFU and forwarded to each subscriber. This
keeps client uplink constant regardless of participant count and gives the
server a single place to tap media for recording.

## Request lifecycle examples

**Create + join a session**

1. Agent `POST /api/sessions` → service creates a `Session` (status `pending`,
   unique `inviteToken`) and logs `session_created`.
2. Agent shares `inviteUrl`.
3. Customer `GET /api/sessions/token/:token` (validate) → `POST /api/sessions/join`
   attaches `customerId`.
4. Both clients open the Video Room → `joinRoom` over Socket.IO → SFU router
   created → transports negotiated → produce/consume.

**Recording**

1. Agent `POST /api/recordings/start` → `Recording` doc (`recording`), recorder
   spins up PlainTransports + ffmpeg, broadcasts `recordingStatus`.
2. Agent `POST /api/recordings/stop` → ffmpeg flushed, status → `processing` →
   `ready`; file size/duration persisted; broadcast `recordingStatus`.
3. Anyone with access `GET /api/recordings/:id` to download.

## Scaling notes

- Mediasoup workers scale vertically with CPU cores (`MEDIASOUP_NUM_WORKERS`).
- Rooms are in-memory; for multi-instance horizontal scaling, pin a session to
  an instance (sticky routing) or introduce a Socket.IO adapter (e.g. Redis) +
  a worker/router registry. State of record (sessions, messages, recordings)
  already lives in MongoDB / disk.
- Local file storage can be swapped for object storage (e.g. S3) behind the file
  and recording services without touching controllers.
```

