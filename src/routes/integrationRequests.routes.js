import express from 'express';
import { body, param, query } from 'express-validator';
import { auth, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { IntegrationRequest } from '../models/integrationRequest.model.js';
import { Land } from '../models/land.model.js';
import { Notification } from '../models/notification.model.js';

const router = express.Router();

// Notifications helper
async function createNotification(user, type, title, body) {
  try { await Notification.create({ user, type, title, body }); } catch (_) { /* noop */ }
}

// Create Integration Request
router.post(
  '/',
  auth,
  body('recipient').isMongoId(),
  body('land').optional().isMongoId(),
  body('lat').optional().isFloat({ min: -90, max: 90 }),
  body('lng').optional().isFloat({ min: -180, max: 180 }),
  body('radiusMeters').optional().isInt({ min: 1 }).toInt(),
  validate,
  async (req, res, next) => {
    try {
      const requesterId = req.user._id;
      const recipientId = req.body.recipient;

      // rate limit: 10/day per requester
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const todayCount = await IntegrationRequest.countDocuments({ requester: requesterId, createdAt: { $gte: since } });
      if (todayCount >= 10) return res.status(429).json({ error: 'rate_limited', message: 'Daily limit reached (10)' });

      let landId = req.body.land;
      if (landId) {
        const land = await Land.findById(landId);
        if (!land) return res.status(400).json({ error: 'invalid_land' });
        const isOwner = String(land.owner) === String(requesterId);
        if (!isOwner) {
          const { lat, lng } = req.body;
          const radius = Number(req.body.radiusMeters || 5000);
          if (land.geo && typeof lat !== 'undefined' && typeof lng !== 'undefined') {
            // verify proximity to provided lat/lng
            const nearby = await Land.findOne({
              _id: land._id,
              geo: {
                $near: {
                  $geometry: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
                  $maxDistance: radius
                }
              }
            }).select('_id');
            if (!nearby) return res.status(400).json({ error: 'land_not_nearby' });
          } else {
            return res.status(400).json({ error: 'ownership_or_nearby_required', message: 'Provide lat/lng for proximity check if land is not yours' });
          }
        }
      }

      const item = await IntegrationRequest.create({
        requester: requesterId,
        recipient: recipientId,
        land: landId || undefined,
        status: 'pending',
        // legacy aliases for backward compat
        from: requesterId,
        to: recipientId
      });

      await Promise.all([
        createNotification(requesterId, 'integration_request_sent', 'Integration request sent', `Your request to user ${recipientId} has been sent.`),
        createNotification(recipientId, 'integration_request_received', 'New integration request', `You have received an integration request from user ${requesterId}.`)
      ]);

      res.status(201).json({ item });
    } catch (e) { next(e); }
  }
);

// My requests (as requester)
router.get('/mine', auth, async (req, res, next) => {
  try {
    const items = await IntegrationRequest.find({ requester: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) { next(e); }
});

// Incoming requests (as recipient)
router.get('/incoming', auth, async (req, res, next) => {
  try {
    const items = await IntegrationRequest.find({ recipient: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) { next(e); }
});

// Decide on a request (recipient or admin override)
router.patch(
  '/:id/decision',
  auth,
  param('id').isMongoId(),
  body('decision').isIn(['approved', 'rejected']),
  validate,
  async (req, res, next) => {
    try {
      const { decision } = req.body;
      const reqDoc = await IntegrationRequest.findById(req.params.id);
      if (!reqDoc) return res.status(404).json({ error: 'not_found' });

      const isRecipient = String(reqDoc.recipient) === String(req.user._id);
      const isAdmin = req.user.role === 'admin';
      if (!isRecipient && !isAdmin) return res.status(403).json({ error: 'forbidden' });

      reqDoc.status = decision;
      await reqDoc.save();

      await Promise.all([
        createNotification(reqDoc.requester, 'integration_request_' + decision, `Request ${decision}`, `Your integration request was ${decision}.`),
        createNotification(reqDoc.recipient, 'integration_request_' + decision, `Request ${decision}`, `You have ${decision} an integration request.`)
      ]);

      res.json({ item: reqDoc });
    } catch (e) { next(e); }
  }
);

export default router;
