import express from 'express';
import { body, query } from 'express-validator';
import { Review } from '../models/review.model.js';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

router.get('/', query('product').optional().isMongoId(), validate, async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.product) filter.product = req.query.product;
    const items = await Review.find(filter).limit(200);
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/', auth, body('product').isMongoId(), body('rating').isInt({ min: 1, max: 5 }), validate, async (req, res, next) => {
  try {
    const item = await Review.findOneAndUpdate(
      { product: req.body.product, user: req.user._id },
      { rating: req.body.rating, comment: req.body.comment },
      { upsert: true, new: true }
    );
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

export default router;
