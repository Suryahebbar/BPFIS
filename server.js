import dotenv from 'dotenv';
import http from 'http';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import app from './src/app.js';
import { connectMongo } from './src/db/mongoose.js';
import logger from './src/utils/logger.js';

dotenv.config();

const require = createRequire(import.meta.url);
const __dirname = path.dirname(new URL(import.meta.url).pathname);

const PORT = process.env.PORT || 4000;

// Start server after DB connection
async function start() {
  try {
    await connectMongo();

    // Ensure uploads directory exists
    const uploadsDir = path.resolve('uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Serve OpenAPI spec from project root
    const openapiPath = path.join(process.cwd(), 'openapi.json');
    app.get('/openapi.json', (req, res) => {
      if (fs.existsSync(openapiPath)) {
        res.type('application/json');
        fs.createReadStream(openapiPath).pipe(res);
      } else {
        res.status(404).json({ error: 'not_found', message: 'OpenAPI spec not found' });
      }
    });

    const server = http.createServer(app);

    server.listen(PORT, () => {
      logger.info(`Server listening on http://localhost:${PORT}`);
    });

    const shutdown = (signal) => {
      return () => {
        logger.info(`${signal} received. Shutting down...`);
        server.close(() => {
          logger.info('HTTP server closed');
          process.exit(0);
        });
        // Force exit after timeout
        setTimeout(() => process.exit(1), 10000).unref();
      };
    };

    process.on('SIGINT', shutdown('SIGINT'));
    process.on('SIGTERM', shutdown('SIGTERM'));
  } catch (err) {
    logger.error('Startup error', { error: err.message, stack: err.stack });
    process.exit(1);
  }
}

start();
