# SupportVision — Socket.IO Event Reference

The Socket.IO server handles **WebRTC signaling**, **chat**, **typing
indicators**, and **reconnection**. It runs on the same origin as the REST API.

## Connecting

The client must authenticate with its JWT during the handshake:

```ts
io(SOCKET_URL, { auth: { token: "<jwt>" }, transports: ["websocket"] });
```

The server verifies the token in a middleware and attaches `socket.user`
(`{ sub, name, role }`). Unauthenticated connections are rejected.

Events that need a response use the **ack callback** pattern. Any handler may
return `{ error: "message" }` instead of the success payload.

---

## Client → Server

| Event | Payload | Ack response | Description |
| --- | --- | --- | --- |
| `joinRoom` | `{ sessionId }` | `{ rtpCapabilities, producers[], participants[], reconnected }` | Join the media room; lazily creates the Mediasoup router. |
| `createWebRtcTransport` | `{ direction: "send" \| "recv" }` | `{ params }` | Create a WebRTC transport; `params` feed `device.createSend/RecvTransport`. |
| `connectTransport` | `{ transportId, dtlsParameters }` | `{ connected: true }` | Complete DTLS handshake for a transport. |
| `produce` | `{ transportId, kind, rtpParameters, appData }` | `{ id }` | Publish a local track to the SFU. |
| `consume` | `{ transportId, producerId, rtpCapabilities }` | `{ params }` | Subscribe to a remote producer (created paused). |
| `resumeConsumer` | `{ consumerId }` | `{ resumed: true }` | Resume a consumer after the client attaches it. |
| `closeProducer` | `{ producerId }` | — | Stop publishing a track (e.g. camera off). |
| `mediaStateChange` | `{ kind: "audio" \| "video", enabled }` | — | Broadcast mute/camera state without closing the track. |
| `chatMessage` | `{ content, fileId? }` | `{ ok: true }` | Persist + broadcast a chat message. |
| `typing` | `{ isTyping }` | — | Broadcast a typing indicator. |
| `leaveRoom` | — | — | Graceful leave (no grace window). |
| `disconnect` | — | — | Network drop — triggers the 60s reconnection grace window. |

---

## Server → Client

| Event | Payload | Description |
| --- | --- | --- |
| `peerJoined` | `{ peerId, userId, displayName, role }` | A new participant joined the room. |
| `newProducer` | `{ producerId, peerId, kind, displayName }` | A peer published a track — consume it. |
| `producerClosed` | `{ producerId, peerId }` | A peer stopped a track. |
| `consumerClosed` | `{ consumerId }` | One of your consumers was closed server-side. |
| `mediaStateChange` | `{ peerId, kind, enabled }` | A peer toggled mic/camera. |
| `chatMessage` | `Message` (populated, incl. `fileId`) | New chat message for the session. |
| `typing` | `{ peerId, userId, displayName, isTyping }` | Typing indicator from a peer. |
| `peerDisconnected` | `{ peerId, userId }` | A peer dropped (grace window started). |
| `peerLeft` | `{ peerId, userId, timedOut? }` | A peer left (or the grace window expired). |
| `recordingStatus` | `{ recordingId?, status, ... }` | Recording lifecycle: `recording → processing → ready/failed`. |
| `sessionEnded` | `{ sessionId, duration }` | The session was ended (agent/admin/force-end). |

---

## Signaling flow (happy path)

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Socket.IO + SFU

    C->>S: joinRoom { sessionId }
    S-->>C: { rtpCapabilities, producers, participants }
    C->>S: createWebRtcTransport { direction: "send" }
    S-->>C: { params }
    C->>S: connectTransport { transportId, dtlsParameters }
    C->>S: produce { kind: "audio", rtpParameters }
    S-->>C: { id }
    S-->>C: newProducer (from other peers)
    C->>S: createWebRtcTransport { direction: "recv" }
    C->>S: consume { producerId, rtpCapabilities }
    S-->>C: { params }
    C->>S: resumeConsumer { consumerId }
    Note over C,S: Media now flows browser ⇄ SFU ⇄ browser
```

## Reconnection

```mermaid
stateDiagram-v2
    [*] --> Connected
    Connected --> Disconnected: socket drop
    Disconnected --> Connected: joinRoom within 60s (reconnected=true)
    Disconnected --> Left: 60s grace window elapses
    Connected --> Left: leaveRoom
    Left --> [*]
```
