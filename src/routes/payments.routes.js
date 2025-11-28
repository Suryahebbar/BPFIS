import express from 'express';
import { auth, restrictTo } from '../middleware/auth.js';
import { Order } from '../models/order.model.js';

const router = express.Router();

router.post('/:orderId/mark-paid', auth, restrictTo('admin'), async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ error: 'not_found' });
    order.paymentTargets = order.paymentTargets.map(t => ({ ...t.toObject(), status: 'paid' }));
    order.status = 'paid';
    await order.save();
    res.json({ order });
  } catch (e) { next(e); }
});

export default router;
