import express from 'express';
import crypto from 'crypto';
import { body } from 'express-validator';
import { validate } from '../middleware/validation.js';
import { OtpToken } from '../models/otpToken.model.js';
import { sendSms } from '../services/sms.service.js';

const router = express.Router();

router.post('/send', body('phone').optional().isString(), body('email').optional().isEmail(), validate, async (req, res, next) => {
  try {
    const target = req.body.phone || req.body.email;
    if (!target) return res.status(400).json({ error: 'bad_request', message: 'phone or email required' });
    const code = ('' + Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await OtpToken.create({ phone: req.body.phone, email: req.body.email, code, expiresAt });
    if (req.body.phone) await sendSms({ to: req.body.phone, message: `Your OTP is ${code}` });
    res.json({ sent: true });
  } catch (e) { next(e); }
});

router.post('/verify', body('phone').optional().isString(), body('email').optional().isEmail(), body('code').isLength({ min: 4 }), validate, async (req, res, next) => {
  try {
    const q = req.body.phone ? { phone: req.body.phone } : { email: req.body.email };
    const rec = await OtpToken.findOne({ ...q, code: req.body.code });
    if (!rec) return res.status(400).json({ error: 'invalid_otp' });
    if (rec.expiresAt < new Date()) return res.status(400).json({ error: 'expired_otp' });
    await OtpToken.deleteMany(q);
    res.json({ verified: true });
  } catch (e) { next(e); }
});

export default router;
