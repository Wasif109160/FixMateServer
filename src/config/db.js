const { MongoClient } = require('mongodb');

let cachedClient = null;
let cachedDb = null;
let indexesPromise = null;

async function ensureIndexes(db) {
  if (!indexesPromise) {
    indexesPromise = Promise.all([
      db.collection('payments').createIndex(
        { stripeSessionId: 1 },
        { unique: true, name: 'uniq_stripe_session_id' }
      ),
      db.collection('services').createIndex(
        { approvalStatus: 1, isAvailable: 1, createdAt: -1 },
        { name: 'idx_services_public_listing' }
      ),
      db.collection('bookings').createIndex(
        { customerEmail: 1 },
        { name: 'idx_bookings_customer_email' }
      ),
      db.collection('bookings').createIndex(
        { technicianEmail: 1 },
        { name: 'idx_bookings_technician_email' }
      ),
    ]).catch((err) => {
      indexesPromise = null;
      console.error('Index creation error:', err.message);
    });
  }
  await indexesPromise;
}

async function connectToDatabase() {
  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb };
  }

  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME || 'fixmate';

  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not defined');
  }

  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
  });

  await client.connect();
  const db = client.db(dbName);

  cachedClient = client;
  cachedDb = db;

  await ensureIndexes(db);

  return { client: cachedClient, db: cachedDb };
}

async function getDb() {
  const { db } = await connectToDatabase();
  return db;
}

module.exports = { connectToDatabase, getDb };
