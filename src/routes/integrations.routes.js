import express from 'express';
import { auth } from '../middleware/auth.js';
import { Agreement } from '../models/agreement.model.js';
import { recordAgreementOnChain } from '../services/blockchain.service.js';

const router = express.Router();

router.post('/agreements', auth, async (req, res, next) => {
  try {
    const meta = req.body?.metadata || {};
    const parties = req.body?.parties || [req.user._id];
    let chain = await recordAgreementOnChain(meta);
    const ag = await Agreement.create({ parties, metadata: meta, txHash: chain.txHash, contractAddress: chain.contractAddress });
    res.status(201).json({ agreement: ag });
  } catch (e) { next(e); }
});

router.get('/agreements', auth, async (req, res, next) => {
  try {
    const items = await Agreement.find({ parties: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) { next(e); }
});

export default router;
