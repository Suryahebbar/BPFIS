import winston from 'winston';
import morgan from 'morgan';
import { config } from '../config/config.js';

const logger = winston.createLogger({
  level: config.logLevel,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

export const morganStream = {
  write: (message) => logger.info(message.trim()),
};

export default logger;
