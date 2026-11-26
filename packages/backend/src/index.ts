import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
import { connectDatabase } from './config/database';
import { SocketServer } from './sockets/socket.server';
import { AgentOrchestrator } from './orchestrator/AgentOrchestrator';

// Route imports
import { authRouter } from './routes/auth.routes';
import { contentRouter } from './routes/content.routes';
import { agentRouter } from './routes/agent.routes';
import { storageRouter } from './routes/storage.routes';
import { socialRouter } from './routes/social.routes';
import { recoveryRouter } from './routes/recovery.routes';
import { audienceRouter } from './routes/audience.routes';
import { blockchainRouter } from './routes/blockchain.routes';
import { notificationRouter, profileRouter } from './routes/notification.routes';

export const app = express();
export const httpServer = http.createServer(app);

// Initialize WebSockets
export const io = SocketServer.initialize(httpServer);

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    product: 'CreatorVault 2.0',
    timestamp: new Date().toISOString(),
    env: config.env,
    agentsActive: !AgentOrchestrator.getInstance().isEmergencyStopped()
  });
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/content', contentRouter);
app.use('/api/agents', agentRouter);
app.use('/api/storage', storageRouter);
app.use('/api/social', socialRouter);
app.use('/api/recovery', recoveryRouter);
app.use('/api/audience', audienceRouter);
app.use('/api/blockchain', blockchainRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/profile', profileRouter);

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[App Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(config.env === 'development' ? { stack: err.stack } : {})
  });
});

// Start Server
export async function startServer() {
  try {
    await connectDatabase();
    
    // Start Autonomous Agent Orchestrator
    const orchestrator = AgentOrchestrator.getInstance();
    await orchestrator.startAll();

    httpServer.listen(config.port, () => {
      console.log(`=======================================================`);
      console.log(`🚀 CreatorVault 2.0 Backend & Agent Network Running`);
      console.log(`📡 HTTP & Socket.IO: http://localhost:${config.port}`);
      console.log(`🛡️ Autonomous Agents: 8 Active Sentinel Workers`);
      console.log(`📦 Storage: IPFS Multi-Provider Engine`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Fatal: Failed to start server:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

