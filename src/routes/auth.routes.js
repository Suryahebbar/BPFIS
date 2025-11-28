import express from 'express';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import { User } from '../models/user.model.js';
import { validate } from '../middleware/validation.js';
import { config } from '../config/config.js';

const router = express.Router();

const signToken = (user) => jwt.sign({ id: user._id, role: user.role }, config.jwt.secret, { expiresIn: config.jwt.expire });

router.post(
  '/register',
  body('name').notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 8 }),
  validate,
  async (req, res, next) => {
    try {
      const existing = await User.findOne({ email: req.body.email });
      if (existing) return res.status(409).json({ error: 'conflict', message: 'Email in use' });
      const user = await User.create(req.body);
      const token = signToken(user);
      res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
    } catch (e) { next(e); }
  }
);

router.post(
  '/login',
  body('email').isEmail(),
  body('password').notEmpty(),
  validate,
  async (req, res, next) => {
    try {
      const user = await User.findOne({ email: req.body.email }).select('+password');
      if (!user) return res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials' });
      const ok = await user.isPasswordMatch(req.body.password);
      if (!ok) return res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials' });
      const token = signToken(user);
      res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
    } catch (e) { next(e); }
  }
);

export default router;
