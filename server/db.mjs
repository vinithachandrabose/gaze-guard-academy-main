import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

dotenv.config();

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const databaseName = process.env.MONGODB_DB || 'gaze_guard';

let mongoClient;
let mongoDb;

export async function getDb() {
  if (mongoDb) {
    return mongoDb;
  }

  if (!mongoClient) {
    mongoClient = new MongoClient(mongoUri, {
      // keepConnectionAlive ensures dev hot-reload stability
      maxPoolSize: 10,
    });
  }

  if (!mongoClient.topology?.isConnected()) {
    await mongoClient.connect();
  }

  mongoDb = mongoClient.db(databaseName);
  return mongoDb;
}

export async function closeDb() {
  if (mongoClient) {
    await mongoClient.close();
    mongoClient = undefined;
    mongoDb = undefined;
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  await closeDb();
  process.exit(0);
});


