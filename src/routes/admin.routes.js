import express from 'express';
import { auth, restrictTo } from '../middleware/auth.js';
import { User } from '../models/user.model.js';

const router = express.Router();

router.get('/users', auth, restrictTo('admin'), async (req, res, next) => {
  try {
    const users = await User.find().limit(200).select('-password');
    res.json({ users });
  } catch (e) { next(e); }
});

export default router;
