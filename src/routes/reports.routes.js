import express from 'express';
import { auth, restrictTo } from '../middleware/auth.js';
import { Order } from '../models/order.model.js';

const router = express.Router();

router.get('/sales', auth, restrictTo('admin', 'supplier'), async (req, res, next) => {
  try {
    const match = req.user.role === 'supplier' ? { 'items.supplier': req.user._id } : {};
    const agg = await Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      ...(req.user.role === 'supplier' ? [{ $match: { 'items.supplier': req.user._id } }] : []),
      { $group: { _id: '$items.supplier', total: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } }
    ]);
    res.json({ results: agg });
  } catch (e) { next(e); }
});

export default router;
