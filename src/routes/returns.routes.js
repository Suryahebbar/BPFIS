import express from 'express';
import { body, param } from 'express-validator';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { ReturnRequest } from '../models/returnRequest.model.js';

const router = express.Router();

router.post('/', auth, body('order').isMongoId(), body('reason').notEmpty(), validate, async (req, res, next) => {
  try {
    const item = await ReturnRequest.create({ order: req.body.order, reason: req.body.reason, user: req.user._id });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.get('/', auth, async (req, res, next) => {
  try {
    const items = await ReturnRequest.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) { next(e); }
});

router.patch('/:id', auth, param('id').isMongoId(), body('status').isIn(['approved', 'rejected', 'refunded']), validate, async (req, res, next) => {
  try {
    const item = await ReturnRequest.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!item) return res.status(404).json({ error: 'not_found' });
    res.json({ item });
  } catch (e) { next(e); }
});

export default router;
