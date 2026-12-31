import mongoose from 'mongoose';
import dns from 'dns';

// Configure public DNS resolvers to prevent Windows SRV query ECONNREFUSED with MongoDB Atlas
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  console.warn('[DNS Warning] Could not set custom DNS servers:', e.message);
}

let isMongoConnected = false;
let reconnectTimer = null;
const connectedListeners = new Set();

export const onMongoConnected = (listener) => {
  if (typeof listener === 'function') {
    connectedListeners.add(listener);
  }
};

const scheduleReconnect = () => {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) return;
    await connectDB();
  }, 30000);
  if (typeof reconnectTimer.unref === 'function') {
    reconnectTimer.unref();
  }
};

export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cinecraft_media';

  // Enable buffering so queries wait safely instead of throwing bufferCommands error
  mongoose.set('bufferCommands', true);

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
      autoIndex: true,
    });
    isMongoConnected = true;
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    for (const fn of connectedListeners) {
      Promise.resolve(fn()).catch(() => {});
    }
    return conn;
  } catch (error) {
    isMongoConnected = false;
    console.warn(`[Database Warning] MongoDB connection failed: ${error.message}. Running in memory-safe failover mode.`);
    scheduleReconnect();
    return null;
  }
};

mongoose.connection.on('connected', () => {
  isMongoConnected = true;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  for (const fn of connectedListeners) {
    Promise.resolve(fn()).catch(() => {});
  }
});

mongoose.connection.on('disconnected', () => {
  isMongoConnected = false;
});

mongoose.connection.on('error', () => {
  isMongoConnected = false;
});

export const getIsMongoConnected = () => isMongoConnected && mongoose.connection.readyState === 1;
