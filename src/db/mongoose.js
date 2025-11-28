import mongoose from 'mongoose';
import { config } from '../config/config.js';
import logger from '../utils/logger.js';

mongoose.set('strictQuery', true);

export async function connectMongo() {
  const uri = config.mongoUri;
  try {
    await mongoose.connect(uri, {
      dbName: uri.includes('/') ? undefined : 'salisb'
    });
    logger.info('Connected to MongoDB');
  } catch (err) {
    logger.error('Mongo connection error', { error: err.message });
    throw err;
  }
}

export default mongoose;
