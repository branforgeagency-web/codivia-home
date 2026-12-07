const mongoose = require('mongoose');
const dns = require('dns');
const env = require('./env');

const CONNECT_OPTIONS = { serverSelectionTimeoutMS: 6000 };
const ATLAS_CLUSTER_HOST = 'cluster0.ytkhxbk.mongodb.net';

try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch {
  console.warn('[MongoDB] Custom DNS servers could not be applied.');
}

const buildDirectShardUri = (srvUri) => {
  const match = srvUri.match(/mongodb\+srv:\/\/([^:]+):([^@]+)@[^/]+\/([^?]*)/);
  if (!match) return null;
  const [, username, password, databaseName] = match;
  return `mongodb://${username}:${password}@ac-muaytxd-shard-00-00.ytkhxbk.mongodb.net:27017,ac-muaytxd-shard-00-01.ytkhxbk.mongodb.net:27017,ac-muaytxd-shard-00-02.ytkhxbk.mongodb.net:27017/${databaseName || 'Codivia'}?ssl=true&replicaSet=atlas-n3pyh9-shard-0&authSource=admin&retryWrites=true&w=majority`;
};

const connect = async (uri, label) => {
  const conn = await mongoose.connect(uri, CONNECT_OPTIONS);
  console.log(`[MongoDB Connected${label}] ${conn.connection.host} (${conn.connection.name})`);
};

const connectDB = async () => {
  const uri = env.mongoUri;

  try {
    await connect(uri, '');
    return;
  } catch (error) {
    const srvBlocked = error.message.includes('querySrv') && uri.includes(ATLAS_CLUSTER_HOST);
    const directUri = srvBlocked ? buildDirectShardUri(uri) : null;

    if (!directUri) {
      console.error(`[MongoDB Connection Error] ${error.message}`);
      return;
    }

    console.log('[MongoDB] SRV lookup blocked. Falling back to direct cluster shards...');
    try {
      await connect(directUri, ' via Direct Shards');
    } catch (directError) {
      console.error(`[MongoDB Connection Error] ${directError.message}`);
    }
  }
};

module.exports = connectDB;
