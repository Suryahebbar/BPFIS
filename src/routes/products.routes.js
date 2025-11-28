import express from 'express';
import { body, param, query } from 'express-validator';
import { Product } from '../models/product.model.js';
import { auth, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

router.get(
  '/',
  query('q').optional().isString(),
  query('category').optional().isString(),
  query('minPrice').optional().isFloat({ min: 0 }),
  query('maxPrice').optional().isFloat({ min: 0 }),
  validate,
  async (req, res, next) => {
    try {
      const { q, category, minPrice, maxPrice } = req.query;
      const filter = { active: true };
      if (category) filter.category = category;
      if (minPrice || maxPrice) filter.price = { ...(minPrice ? { $gte: Number(minPrice) } : {}), ...(maxPrice ? { $lte: Number(maxPrice) } : {}) };
      if (q) filter.$text = { $search: q };
      const items = await Product.find(filter).limit(100).lean();
      res.json({ items });
    } catch (e) { next(e); }
  }
);

router.post(
  '/',
  auth,
  restrictTo('supplier', 'admin'),
  body('name').notEmpty(),
  body('price').isFloat({ min: 0 }),
  validate,
  async (req, res, next) => {
    try {
      const doc = await Product.create({ ...req.body, supplier: req.user._id });
      res.status(201).json({ item: doc });
    } catch (e) { next(e); }
  }
);

router.get('/:id', param('id').isMongoId(), validate, async (req, res, next) => {
  try {
    const item = await Product.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'not_found' });
    res.json({ item });
  } catch (e) { next(e); }
});

router.put(
  '/:id',
  auth,
  restrictTo('supplier', 'admin'),
  param('id').isMongoId(),
  validate,
  async (req, res, next) => {
    try {
      const item = await Product.findOneAndUpdate({ _id: req.params.id, supplier: req.user._id }, req.body, { new: true });
      if (!item) return res.status(404).json({ error: 'not_found' });
      res.json({ item });
    } catch (e) { next(e); }
  }
);

router.delete(
  '/:id',
  auth,
  restrictTo('supplier', 'admin'),
  param('id').isMongoId(),
  validate,
  async (req, res, next) => {
    try {
      const item = await Product.findOneAndUpdate({ _id: req.params.id, supplier: req.user._id }, { active: false }, { new: true });
      if (!item) return res.status(404).json({ error: 'not_found' });
      res.json({ item });
    } catch (e) { next(e); }
  }
);

export default router;
