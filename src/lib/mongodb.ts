import { MongoClient, Db, Collection, Document } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || 'expanders360_documents';

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable');
}

interface MongoGlobal {
  conn: MongoClient | null;
  promise: Promise<MongoClient> | null;
}

declare global {
  var __mongo: MongoGlobal | undefined;
}

let cached = global.__mongo;

if (!cached) {
  cached = global.__mongo = { conn: null, promise: null };
}

export async function connectToMongoDB(): Promise<MongoClient> {
  if (cached!.conn) {
    return cached!.conn;
  }

  if (!cached!.promise) {
    const opts = {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    cached!.promise = MongoClient.connect(MONGODB_URI!, opts);
  }

  try {
    cached!.conn = await cached!.promise;
  } catch (e) {
    cached!.promise = null;
    throw e;
  }

  return cached!.conn;
}

export async function getMongoDatabase(): Promise<Db> {
  const client = await connectToMongoDB();
  return client.db(MONGODB_DB_NAME);
}

export async function getDocumentsCollection(): Promise<Collection> {
  const db = await getMongoDatabase();
  return db.collection('documents');
}

class MongoDBService {
  private static instance: MongoDBService;

  public static getInstance(): MongoDBService {
    if (!MongoDBService.instance) {
      MongoDBService.instance = new MongoDBService();
    }
    return MongoDBService.instance;
  }

  async getDb(): Promise<Db> {
    return await getMongoDatabase();
  }

  async getCollection<T extends Document = Document>(name: string): Promise<Collection<T>> {
    const db = await this.getDb();
    return db.collection<T>(name);
  }

  async testConnection(): Promise<boolean> {
    try {
      const client = await connectToMongoDB();
      await client.db('admin').command({ ping: 1 });
      return true;
    } catch (error) {
      console.error('MongoDB connection test failed:', error);
      return false;
    }
  }
}

export default MongoDBService;
