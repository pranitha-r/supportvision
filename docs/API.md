# SupportVision — REST API Reference

Base URL: `http://localhost:4000/api`

All responses are JSON and include a `success` boolean. Protected endpoints
require an `Authorization: Bearer <JWT>` header. Errors use the shape:

```json
{ "success": false, "message": "Human readable error", "details": [] }
```

| Status | Meaning |
| --- | --- |
| `400` | Validation error / bad request |
| `401` | Missing or invalid token |
| `403` | Authenticated but not allowed (role / ownership) |
| `404` | Resource not found |
| `409` | Conflict (e.g. email already registered) |
| `500` | Unexpected server error |

---

## Authentication

### `POST /auth/register`

Create a new account. Public.

```jsonc
// Request
{ "name": "Jane Doe", "email": "jane@acme.com", "password": "Password123", "role": "agent" }
// role ∈ "agent" | "customer"  (admins are seeded, not self-registered)

// 201 Response
{
  "success": true,
  "token": "<jwt>",
  "user": { "id": "…", "name": "Jane Doe", "email": "jane@acme.com", "role": "agent" }
}
```

### `POST /auth/login`

```jsonc
// Request
{ "email": "agent@supportvision.dev", "password": "Password123" }

// 200 Response
{ "success": true, "token": "<jwt>", "user": { "id": "…", "name": "…", "role": "agent" } }
```

### `GET /auth/me` 🔒

Returns the authenticated user's profile.

```jsonc
{ "success": true, "user": { "id": "…", "name": "…", "email": "…", "role": "agent" } }
```

---

## Sessions

### `GET /sessions/token/:token`

Public — validate an invite token (used by the customer join page).

```jsonc
{
  "success": true,
  "valid": true,
  "session": { "sessionId": "…", "title": "Billing help", "agent": { "name": "Jane Doe" } }
}
```

### `POST /sessions` 🔒 _(agent, admin)_

Create a session and generate an invite token + URL.

```jsonc
// Request
{ "title": "Billing help for Acme Corp" }

// 201 Response
{
  "success": true,
  "session": { "sessionId": "…", "status": "pending", "inviteToken": "…", … },
  "inviteToken": "…",
  "inviteUrl": "http://localhost:5173/join/…"
}
```

### `GET /sessions` 🔒

List sessions visible to the caller (agents see their own, customers see those
they joined, admins see all). Optional `?status=pending|active|ended`.

```jsonc
{ "success": true, "sessions": [ { "sessionId": "…", "title": "…", "status": "active", … } ] }
```

### `GET /sessions/:id` 🔒

Get a single session (by `sessionId`) plus its event log. Access controlled.

```jsonc
{ "success": true, "session": { … }, "events": [ { "eventType": "session_started", … } ] }
```

### `POST /sessions/join` 🔒 _(customer, admin)_

Attach the caller to a session via invite token.

```jsonc
// Request
{ "inviteToken": "…" }
// 200 Response
{ "success": true, "sessionId": "…", "session": { … } }
```

### `POST /sessions/end` 🔒 _(agent, admin)_

End a session; computes duration and marks participants left.

```jsonc
// Request
{ "sessionId": "…" }
// 200 Response
{ "success": true, "session": { "status": "ended", "duration": 642, … } }
```

---

## Messages

### `POST /messages` 🔒

Persist a chat message (chat is normally sent over Socket.IO; this is the REST
fallback).

```jsonc
// Request
{ "sessionId": "…", "content": "Hello!", "fileId": "<optional file id>" }
// 201 Response
{ "success": true, "message": { "_id": "…", "senderName": "…", "content": "Hello!", … } }
```

### `GET /messages/:sessionId` 🔒

Return the full chat history for a session (ascending by timestamp).

```jsonc
{ "success": true, "messages": [ { "senderName": "…", "content": "…", "timestamp": "…" } ] }
```

---

## Files

Allowed types: **PDF, DOCX, PNG, JPG** (configurable size limit, default 25 MB).

### `POST /files/upload` 🔒

`multipart/form-data` with fields `sessionId` and `file`.

```jsonc
// 201 Response
{ "success": true, "file": { "_id": "…", "fileName": "report.pdf", "mimeType": "application/pdf", "sizeBytes": 12345 } }
```

### `GET /files/session/:sessionId` 🔒

List files shared in a session.

```jsonc
{ "success": true, "files": [ { "_id": "…", "fileName": "…", "sizeBytes": 123 } ] }
```

### `GET /files/:id` 🔒

Download a file (streams the binary with `Content-Disposition: attachment`).

---

## Recordings

### `POST /recordings/start` 🔒 _(agent, admin)_

Start server-side recording for a session.

```jsonc
// Request
{ "sessionId": "…" }
// 201 Response
{ "success": true, "recording": { "_id": "…", "status": "recording", "startedAt": "…" } }
```

### `POST /recordings/stop` 🔒 _(agent, admin)_

Stop recording. Status transitions `recording → processing → ready` (broadcast
over Socket.IO as `recordingStatus`).

```jsonc
{ "success": true, "recording": { "_id": "…", "status": "processing" } }
```

### `GET /recordings` 🔒

List recordings visible to the caller. Optional `?sessionId=…`.

```jsonc
{ "success": true, "recordings": [ { "_id": "…", "status": "ready", "durationSeconds": 642 } ] }
```

### `GET /recordings/:id` 🔒

Download a finished recording (`.webm`).

---

## Admin 🔒 _(admin only)_

### `GET /admin/sessions`

All sessions across the platform (sorted by status, then recency).

### `GET /admin/analytics`

```jsonc
{
  "success": true,
  "analytics": {
    "activeSessions": 2,
    "completedSessions": 17,
    "pendingSessions": 1,
    "averageDurationSeconds": 540,
    "totalDurationSeconds": 9180,
    "liveMediaRooms": 2
  }
}
```

### `POST /admin/sessions/:id/force-end`

Force-end any session immediately.

### `GET /admin/sessions/:id/logs`

Full event log for a session.

```jsonc
{ "success": true, "events": [ { "eventType": "participant_joined", "timestamp": "…" } ] }
```

---

## Health

### `GET /health`

```jsonc
{ "success": true, "status": "ok", "service": "supportvision-api" }
```
