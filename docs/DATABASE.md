# SupportVision — Database Schema

MongoDB (Mongoose). Six collections. All collections carry Mongoose
`timestamps` (`createdAt`, `updatedAt`) unless noted.

## Entity relationship

```mermaid
erDiagram
    USER ||--o{ SESSION : "agent creates"
    USER ||--o{ SESSION : "customer joins"
    SESSION ||--o{ MESSAGE : has
    SESSION ||--o{ FILE : has
    SESSION ||--o{ RECORDING : has
    SESSION ||--o{ SESSION_EVENT : logs
    USER ||--o{ MESSAGE : sends
    USER ||--o{ FILE : uploads
    FILE ||--o| MESSAGE : "attached to"

    USER {
        ObjectId _id
        string name
        string email UK
        string password "hashed, select:false"
        string role "agent|customer|admin"
    }
    SESSION {
        ObjectId _id
        string sessionId UK "uuid"
        string title
        ObjectId agentId FK
        ObjectId customerId FK
        string status "pending|active|ended"
        string inviteToken UK
        date startTime
        date endTime
        number duration "seconds"
        array participants
    }
    MESSAGE {
        ObjectId _id
        string sessionId FK
        ObjectId senderId FK
        string senderName
        string content
        ObjectId fileId FK "optional"
        date timestamp
    }
    FILE {
        ObjectId _id
        string sessionId FK
        ObjectId uploaderId FK
        string uploaderName
        string fileName
        string storedName
        string filePath
        string mimeType
        number sizeBytes
    }
    RECORDING {
        ObjectId _id
        string sessionId FK
        ObjectId startedBy FK
        string filePath
        string fileName
        string mimeType
        number sizeBytes
        string status "recording|processing|ready|failed"
        date startedAt
        date stoppedAt
        number durationSeconds
    }
    SESSION_EVENT {
        ObjectId _id
        string sessionId FK
        string eventType
        ObjectId actorId FK
        mixed metadata
        date timestamp
    }
```

## Collections

### `users`
| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | required |
| `email` | String | required, unique, lowercased |
| `password` | String | required, bcrypt-hashed, `select: false` |
| `role` | String | `agent` \| `customer` \| `admin` (default `customer`) |

Password is hashed in a pre-save hook; `comparePassword()` is exposed for login.
`toJSON` strips `password` and `__v`.

### `sessions`
| Field | Type | Notes |
| --- | --- | --- |
| `sessionId` | String | required, **unique** (uuid v4) |
| `title` | String | default `"Support Session"` |
| `agentId` | ObjectId → User | required |
| `customerId` | ObjectId → User | set on join |
| `status` | String | `pending` \| `active` \| `ended` |
| `inviteToken` | String | required, **unique** (crypto random) |
| `startTime` / `endTime` | Date | set on first join / on end |
| `duration` | Number | seconds, computed on end |
| `participants[]` | Subdoc | `{ userId, role, joinTime, leaveTime, connected }` |

### `messages`
| Field | Type | Notes |
| --- | --- | --- |
| `sessionId` | String | indexed |
| `senderId` | ObjectId → User | required |
| `senderName` | String | denormalized for fast render |
| `content` | String | required |
| `fileId` | ObjectId → File | optional (file-share messages) |
| `timestamp` | Date | indexed |

### `files`
| Field | Type | Notes |
| --- | --- | --- |
| `sessionId` | String | indexed |
| `uploaderId` | ObjectId → User | required |
| `uploaderName` | String | denormalized |
| `fileName` | String | original name |
| `storedName` | String | unique on-disk name |
| `filePath` | String | absolute path on the server |
| `mimeType` | String | validated allow-list |
| `sizeBytes` | Number | |

### `recordings`
| Field | Type | Notes |
| --- | --- | --- |
| `sessionId` | String | indexed |
| `startedBy` | ObjectId → User | required |
| `filePath` / `fileName` / `mimeType` / `sizeBytes` | — | populated when ready |
| `status` | String | `recording` \| `processing` \| `ready` \| `failed` |
| `startedAt` / `stoppedAt` | Date | |
| `durationSeconds` | Number | |

### `sessionevents`
| Field | Type | Notes |
| --- | --- | --- |
| `sessionId` | String | indexed |
| `eventType` | String | e.g. `session_created`, `participant_joined`, `recording_started` |
| `actorId` | ObjectId → User | optional |
| `metadata` | Mixed | arbitrary context |
| `timestamp` | Date | indexed |

## Event types

`session_created`, `session_started`, `session_ended`, `participant_joined`,
`participant_left`, `participant_disconnected`, `participant_reconnected`,
`recording_started`, `recording_stopped`, `file_shared`.
