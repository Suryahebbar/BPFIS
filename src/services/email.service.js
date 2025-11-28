import nodemailer from 'nodemailer';
import { config } from '../config/config.js';
import logger from '../utils/logger.js';

let transporter;
if (config.smtp.host) {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: false,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
}

export async function sendEmail({ to, subject, text, html }) {
  if (!transporter) {
    logger.warn('SMTP not configured, skipping email send');
    return { skipped: true };
  }
  const info = await transporter.sendMail({ from: config.smtp.from, to, subject, text, html });
  logger.info('Email sent', { messageId: info.messageId });
  return info;
}
