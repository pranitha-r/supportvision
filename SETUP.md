/**
 * SETUP & DEPLOYMENT GUIDE
 */

# SupportVision - Setup Guide

## Quick Start with Docker

```bash
# 1. Clone and enter the directory
cd supportvision

# 2. Copy and configure environment
cp .env.example .env

# 3. Update .env with your settings (optional for local testing)
# MEDIASOUP_ANNOUNCED_IP=your_public_ip  # for cross-machine calls
# JWT_SECRET=your_secure_random_string

# 4. Build and run all services
docker compose up --build

# 5. Seed demo data (in another terminal)
docker compose exec backend npm run seed

# 6. Access the application
# Frontend: http://localhost:8080
# API: http://localhost:4000/api/health
# MongoDB: localhost:27017
```

## Demo Accounts

After seeding, use these credentials:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@supportvision.dev | Password123 |
| Agent | agent@supportvision.dev | Password123 |
| Customer | customer@supportvision.dev | Password123 |

## Local Development Setup

### Prerequisites
- Node.js 20+
- MongoDB 7 (or `docker run -d -p 27017:27017 mongo:7`)
- ffmpeg (for recordings)
- Python 3 + build tools (for mediasoup compilation)

### Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env if needed
npm install          # Compiles mediasoup (takes 2-5 minutes)
npm run dev          # Start dev server on http://localhost:4000
```

### Frontend Setup

```bash
cd frontend
cp .env.example .env
# Edit .env if needed
npm install
npm run dev          # Start Vite dev server on http://localhost:5173
```

## Environment Variables

### Backend (.env)
- `NODE_ENV` - development/production
- `PORT` - API port (default: 4000)
- `MONGO_URI` - MongoDB connection string
- `JWT_SECRET` - Secret for signing tokens (required in production)
- `CLIENT_ORIGIN` - Allowed CORS origins (comma-separated)
- `UPLOAD_DIR` - Where to store files/recordings
- `MEDIASOUP_ANNOUNCED_IP` - Public IP for WebRTC (use LAN/public IP for cross-machine)
- `MEDIASOUP_LISTEN_IP` - Interface to bind (0.0.0.0 for Docker)
- `MEDIASOUP_MIN_PORT` / `MAX_PORT` - RTC port range
- `MEDIASOUP_NUM_WORKERS` - Number of workers (0 = CPU count)

### Frontend (.env)
- `VITE_API_URL` - Backend API URL (e.g., http://localhost:4000)
- `VITE_SOCKET_URL` - Socket.IO server URL (usually same as API)

## Troubleshooting

### Backend won't start
- Check MongoDB is running: `mongosh` should connect
- Verify all required environment variables are set
- Check port 4000 is not in use
- For mediasoup errors, ensure build tools are installed

### Frontend shows connection errors
- Verify `VITE_API_URL` points to the backend
- Check CORS settings in backend .env
- Ensure backend is running on the correct port

### WebRTC calls not working
- Set `MEDIASOUP_ANNOUNCED_IP` to your machine's LAN or public IP
- Ensure UDP ports 40000-49999 are open/forwarded
- Check both machines can reach the backend

### Docker build fails
- Clear Docker cache: `docker system prune -a`
- Ensure you have 2GB+ free disk space
- Try building with: `docker compose build --no-cache`

## API Endpoints

### Health Check
```
GET /api/health
```

### Sessions
```
POST /api/sessions              - Create new session
GET /api/sessions/:sessionId    - Get session details
POST /api/sessions/:id/end      - End session
```

### Auth (coming soon)
```
POST /api/auth/login
POST /api/auth/register
```

## Socket.IO Events (coming soon)

- `joinRoom` - Join a video call room
- `leaveRoom` - Leave room
- `message` - Send chat message
- `typing` - Typing indicator

## Next Steps

1. **Implement Auth**: Complete authentication controllers and JWT verification
2. **Database Models**: Add all MongoDB schema implementations
3. **Socket Handlers**: Implement signaling and chat logic
4. **Frontend Pages**: Create login, dashboard, and video call UI
5. **Testing**: Add unit and integration tests
6. **Deployment**: Set up production environment and CI/CD

## Support

For issues or questions:
1. Check the docs/ directory for detailed documentation
2. Review error logs: `docker compose logs backend`
3. Ensure all environment variables are correctly set
4. Verify network connectivity and firewall settings
