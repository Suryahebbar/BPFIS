import express from 'express';
import multer from 'multer';
import { auth, restrictTo } from '../middleware/auth.js';
import { Cart } from '../models/cart.model.js';
import { Order } from '../models/order.model.js';

const upload = multer({ dest: 'uploads/' });
const router = express.Router();

router.post('/checkout', auth, restrictTo('farmer', 'admin'), async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) return res.status(400).json({ error: 'bad_request', message: 'Cart is empty' });
    const items = cart.items.map(i => ({ product: i.product._id, quantity: i.quantity, price: i.price, supplier: i.product.supplier }));
    const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const targetsMap = new Map();
    for (const i of items) targetsMap.set(i.supplier.toString(), (targetsMap.get(i.supplier.toString()) || 0) + i.price * i.quantity);
    const paymentTargets = Array.from(targetsMap.entries()).map(([supplier, amount]) => ({ supplier, amount }));
    const order = await Order.create({ user: req.user._id, items, total, paymentTargets });
    cart.items = [];
    await cart.save();
    res.status(201).json({ order });
  } catch (e) { next(e); }
});

router.post('/:orderId/payment-proof', auth, upload.single('file'), async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.orderId, user: req.user._id });
    if (!order) return res.status(404).json({ error: 'not_found' });
    order.paymentProofs.push({ filename: req.file.filename, mimetype: req.file.mimetype, size: req.file.size, url: `/uploads/${req.file.filename}` });
    await order.save();
    res.status(201).json({ order });
  } catch (e) { next(e); }
});

export default router;
