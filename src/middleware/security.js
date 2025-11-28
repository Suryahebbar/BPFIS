import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { config } from '../config/config.js';
import { morganStream } from '../utils/logger.js';

export function applySecurity(app) {
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigin,
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(morgan('combined', { stream: morganStream }));
}
