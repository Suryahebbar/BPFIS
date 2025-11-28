import dotenv from 'dotenv';
dotenv.config();

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  logLevel: process.env.LOG_LEVEL || 'info',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/salisb',
  jwt: {
    secret: process.env.JWT_SECRET || 'change_me',
    expire: process.env.JWT_EXPIRE || '30d',
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || 'SALISB <noreply@salisb.local>'
  },
  sms: {
    enabled: process.env.FAST2SMS_API_KEY ? true : false,
    apiKey: process.env.FAST2SMS_API_KEY,
  },
  blockchain: {
    enabled: String(process.env.BLOCKCHAIN_ENABLED).toLowerCase() === 'true',
    rpcUrl: process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545',
    privateKey: process.env.BLOCKCHAIN_PRIVATE_KEY || '',
    contractAddress: process.env.BLOCKCHAIN_CONTRACT_ADDRESS || '',
  },
  ipfs: {
    enabled: String(process.env.IPFS_ENABLED).toLowerCase() === 'true',
    provider: process.env.IPFS_PROVIDER || 'pinata',
    pinataJwt: process.env.PINATA_JWT || '',
  }
};
