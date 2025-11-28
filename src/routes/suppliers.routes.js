import express from 'express';
import { body, param } from 'express-validator';
import { auth, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { Supplier } from '../models/supplier.model.js';

const router = express.Router();

router.get('/', auth, restrictTo('admin'), async (req, res, next) => {
  try {
    const items = await Supplier.find().limit(200);
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/', auth, restrictTo('supplier','admin'), body('companyName').optional().isString(), validate, async (req, res, next) => {
  try {
    const item = await Supplier.findOneAndUpdate(
      { user: req.user._id },
      { user: req.user._id, ...req.body },
      { upsert: true, new: true }
    );
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.get('/:id', auth, param('id').isMongoId(), validate, async (req, res, next) => {
  try {
    const item = await Supplier.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'not_found' });
    res.json({ item });
  } catch (e) { next(e); }
});

export default router;
