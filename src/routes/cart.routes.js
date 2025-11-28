import express from 'express';
import { body } from 'express-validator';
import { auth, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { Cart } from '../models/cart.model.js';
import { Product } from '../models/product.model.js';

const router = express.Router();

router.get('/', auth, restrictTo('farmer', 'admin'), async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    res.json({ cart: cart || { user: req.user._id, items: [] } });
  } catch (e) { next(e); }
});

router.post(
  '/items',
  auth,
  restrictTo('farmer', 'admin'),
  body('product').isMongoId(),
  body('quantity').isInt({ min: 1 }),
  validate,
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.body.product);
      if (!product || !product.active) return res.status(404).json({ error: 'not_found' });
      let cart = await Cart.findOne({ user: req.user._id });
      if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });
      const idx = cart.items.findIndex(i => i.product.toString() === product._id.toString());
      if (idx >= 0) {
        cart.items[idx].quantity += Number(req.body.quantity);
      } else {
        cart.items.push({ product: product._id, quantity: Number(req.body.quantity), price: product.price });
      }
      await cart.save();
      res.status(201).json({ cart });
    } catch (e) { next(e); }
  }
);

router.delete('/items/:productId', auth, restrictTo('farmer', 'admin'), async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.json({ cart: { user: req.user._id, items: [] } });
    cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId);
    await cart.save();
    res.json({ cart });
  } catch (e) { next(e); }
});

export default router;
