import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { config } from './index';

let mongoMemoryServer: MongoMemoryServer | null = null;

export async function connectDatabase(): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);

  try {
    if (!config.useMemoryDb && config.mongoUri) {
      console.log(`[DB] Attempting connection to MongoDB at ${config.mongoUri}`);
      const conn = await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 2000,
      });
      console.log('[DB] Connected to MongoDB cluster successfully.');
      return conn;
    }
  } catch (err) {
    console.warn('[DB] Standalone MongoDB connection failed, falling back to embedded MongoMemoryServer:', (err as Error).message);
  }

  // Fallback to MongoMemoryServer
  try {
    if (!mongoMemoryServer) {
      console.log('[DB] Initializing embedded MongoDB memory instance...');
      mongoMemoryServer = await MongoMemoryServer.create();
    }
    const memoryUri = mongoMemoryServer.getUri();
    console.log(`[DB] Connecting to embedded Mongo memory instance: ${memoryUri}`);
    const conn = await mongoose.connect(memoryUri);
    console.log('[DB] Connected to embedded MongoDB successfully.');
    return conn;
  } catch (memErr) {
    console.error('[DB] Critical: Failed to initialize MongoMemoryServer:', memErr);
    throw memErr;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
    mongoMemoryServer = null;
  }
}

