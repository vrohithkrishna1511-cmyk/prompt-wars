import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let memoryServer = null;
let dbMode = 'mongodb';

export function getDbMode() {
  return dbMode;
}

export async function connectDB() {
  mongoose.set('strictQuery', true);

  if (env.mongoUri) {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
      dbMode = 'mongodb';
      console.log(`Connected to MongoDB: ${env.mongoUri}`);
      return;
    } catch (err) {
      if (!env.useInMemoryDb) {
        throw err;
      }
      console.warn(`Primary MONGODB_URI failed (${err.message}). Falling back to embedded MongoMemoryServer.`);
    }
  }

  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'reclaim_ai' },
  });
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  dbMode = 'in-memory-mongodb';
  console.log(`Connected to embedded MongoDB (demo-ready): ${uri}`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
