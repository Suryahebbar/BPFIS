import express from 'express';
import { body, param } from 'express-validator';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { Agreement } from '../models/agreement.model.js';
import { config } from '../config/config.js';
import { recordAgreementOnChain } from '../services/blockchain.service.js';
import { Notification } from '../models/notification.model.js';

const router = express.Router();

// GET /api/agreements/mine
router.get('/mine', auth, async (req, res, next) => {
  try {
    const items = await Agreement.find({ parties: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) { next(e); }
});

// GET /api/agreements/:id
router.get('/:id', auth, param('id').isMongoId(), validate, async (req, res, next) => {
  try {
    const ag = await Agreement.findById(req.params.id);
    if (!ag) return res.status(404).json({ error: 'not_found' });
    const isParty = (ag.parties || []).some((p) => String(p) === String(req.user._id));
    const isAdmin = req.user.role === 'admin';
    if (!isParty && !isAdmin) return res.status(403).json({ error: 'forbidden' });
    res.json({ item: ag });
  } catch (e) { next(e); }
});

// POST /api/agreements/:id/sign (store signatures.partyA/partyB)
router.post(
  '/:id/sign',
  auth,
  param('id').isMongoId(),
  body('role').isIn(['partyA', 'partyB']),
  body('signature').isString().isLength({ min: 8 }),
  body('accept').optional().isBoolean(),
  validate,
  async (req, res, next) => {
    try {
      const { role, signature } = req.body;
      const accept = Boolean(req.body.accept);
      const ag = await Agreement.findById(req.params.id);
      if (!ag) return res.status(404).json({ error: 'not_found' });

      // Determine party index and authorization
      const idx = role === 'partyA' ? 0 : 1;
      if (!ag.parties?.[idx]) return res.status(400).json({ error: 'invalid_party' });
      if (String(ag.parties[idx]) !== String(req.user._id) && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'forbidden' });
      }

      const meta = ag.metadata || {};
      meta.signatures = meta.signatures || {};
      meta.signatures[role] = { by: req.user._id, signature, at: new Date().toISOString() };

      // On accept, create Draft Agreement
      if (accept) {
        meta.status = meta.status || 'draft';

        // If blockchain enabled, deploy contract and store tx details
        if (config.blockchain.enabled) {
          const chain = await recordAgreementOnChain(meta);
          if (chain && !chain.skipped) {
            ag.txHash = chain.txHash;
            ag.contractAddress = chain.contractAddress;
            meta.status = 'onchain';
            // Notify both parties about on-chain deployment
            const parties = Array.isArray(ag.parties) ? ag.parties : [];
            await Promise.all(
              parties.map((u) =>
                Notification.create({
                  user: u,
                  type: 'agreement_onchain',
                  title: 'Agreement deployed on-chain',
                  body: `Agreement ${ag._id} deployed. Tx: ${chain.txHash}`
                })
              )
            );
          }
        }
      }

      ag.metadata = meta;
      await ag.save();
      res.json({ item: ag });
    } catch (e) { next(e); }
  }
);

export default router;
