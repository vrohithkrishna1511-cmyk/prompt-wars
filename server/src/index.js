import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { Server as SocketIOServer } from 'socket.io';

import { env } from './config/env.js';
import { connectDB, getDbMode } from './config/db.js';
import { UPLOADS_DIR } from './middleware/upload.js';
import { errorHandler } from './middleware/errorHandler.js';
import { setSocketIO } from './services/agents/orchestrator.js';
import { seedDatabaseIfEmpty } from './services/seedService.js';
import { isGeminiConfigured } from './services/geminiService.js';
import { isFirebaseAuthConfigured } from './services/firebaseAuthService.js';
import { getFirebaseAdminStatus } from './config/firebaseAdmin.js';

import authRoutes from './routes/authRoutes.js';
import itemRoutes from './routes/itemRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import verificationRoutes from './routes/verificationRoutes.js';
import recoveryRoutes from './routes/recoveryRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import agentRoutes from './routes/agentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: env.clientUrl,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true,
  },
});

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (token) {
      const decoded = jwt.verify(token, env.jwtSecret);
      socket.userId = decoded.id;
    }
  } catch {
    // Allow read-only anonymous socket for public agent feed if needed
  }
  next();
});

io.on('connection', (socket) => {
  if (socket.userId) {
    socket.join(`user:${socket.userId}`);
  }
});

setSocketIO(io);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'RE:CLAIM AI Backend',
    dbMode: getDbMode(),
    geminiEnabled: isGeminiConfigured(),
    firebaseAuthEnabled: isFirebaseAuthConfigured(),
    firebaseAdmin: getFirebaseAdminStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/verifications', verificationRoutes);
app.use('/api/recovery', recoveryRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/admin', adminRoutes);

// Serve built client in production if present
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(errorHandler);

export async function startServer() {
  await connectDB();
  const seeded = await seedDatabaseIfEmpty(false);
  if (seeded.seeded) {
    console.log(`Seeded demo dataset (${seeded.lostCount} lost, ${seeded.foundCount} found items).`);
  }

  return new Promise((resolve) => {
    server.listen(env.port, () => {
      console.log(`RE:CLAIM AI Server listening on http://localhost:${env.port}`);
      resolve(server);
    });
  });
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule && process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export { app, server };
