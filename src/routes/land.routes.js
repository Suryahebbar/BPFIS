import express from 'express';
import { body, param, query } from 'express-validator';
import multer from 'multer';
import { auth, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { Land } from '../models/land.model.js';
import { Document } from '../models/document.model.js';
import { ocrImage, extractTextFromPdf } from '../services/ocr.service.js';
import { Notification } from '../models/notification.model.js';

const router = express.Router();

// Admin: View all pending lands
router.get('/pending', auth, restrictTo('admin'), async (req, res, next) => {
  try {
    const lands = await Land.find({ 'verification.isVerified': false }).populate('owner', 'name email phone role').sort({ createdAt: -1 }).limit(200);
    const items = lands.map(l => ({ ...l.toObject(), owner: maskContact(l.owner), status: 'pending' }));
    res.json({ items });
  } catch (e) { next(e); }
});
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// Helper: mask sensitive contact details
function maskContact(user) {
  if (!user) return user;
  const masked = { ...user.toObject?.() ? user.toObject() : user };
  if (masked.email) masked.email = masked.email.replace(/(^.).*(@.*$)/, '$1***$2');
  if (masked.phone) masked.phone = masked.phone.replace(/(\d{2})\d{4}(\d{2,})/, '$1****$2');
  return masked;
}

router.get('/', auth, async (req, res, next) => {
  try {
    const items = await Land.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/', auth, body('area').isFloat({ min: 0.01 }), body('location').notEmpty(), validate, async (req, res, next) => {
  try {
    const item = await Land.create({ owner: req.user._id, area: req.body.area, location: req.body.location, documents: req.body.documents || [] });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.get('/:id', auth, param('id').isMongoId(), validate, async (req, res, next) => {
  try {
    // Allow owners to see their own land. Non-owners can see only integrationReady lands (use verification.isVerified as proxy).
    const land = await Land.findById(req.params.id).populate('owner', 'name email phone role');
    if (!land) return res.status(404).json({ error: 'not_found' });
    const isOwner = land.owner && String(land.owner._id) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      const integrationReady = Boolean(land.verification?.isVerified) || Boolean(land.verification?.adminOverride);
      if (!integrationReady) return res.status(403).json({ error: 'forbidden' });
    }
    const owner = maskContact(land.owner);
    res.json({ item: { ...land.toObject(), owner } });
  } catch (e) { next(e); }
});

// Farmer: Register land with document upload + optional geo
router.post(
  '/register',
  auth,
  upload.single('document'),
  body('area').isFloat({ min: 0.01 }),
  body('location').optional().isString().isLength({ min: 1 }),
  body('lat').optional().isFloat({ min: -90, max: 90 }),
  body('lng').optional().isFloat({ min: -180, max: 180 }),
  validate,
  async (req, res, next) => {
    try {
      const { area, location, lat, lng } = req.body;
      const geo = lat !== undefined && lng !== undefined ? { type: 'Point', coordinates: [Number(lng), Number(lat)] } : undefined;

      const land = await Land.create({ owner: req.user._id, area, location: location || '', geo });

      let ocr = { rawText: '', confidence: 0, extractedFields: {} };
      if (req.file && req.file.buffer) {
        // Create Document record
        const doc = await Document.create({
          owner: req.user._id,
          filename: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
          linkedModel: 'Land',
          linkedId: land._id,
          tags: ['land', 'registration']
        });
        // Link to land
        await Land.findByIdAndUpdate(land._id, { $addToSet: { documents: doc._id } });

        // OCR service
        if ((req.file.mimetype || '').includes('pdf')) {
          ocr = await extractTextFromPdf(req.file.buffer);
        } else {
          ocr = await ocrImage(req.file.buffer);
        }
      }

      // Populate rtcFields/aadhaarFields in response; set status=pending
      const rtcFields = ocr.extractedFields || {};
      const aadhaarFields = {};

      const owner = maskContact(await land.populate('owner', 'name email phone role').then(l => l.owner));
      // Notification: land registration submitted
      await Notification.create({
        user: req.user._id,
        type: 'land_registered',
        title: 'Land registration submitted',
        body: `Your land registration for ${location || 'unspecified location'} is pending verification.`
      });
      res.status(201).json({
        item: {
          ...land.toObject(),
          owner,
          rtcFields,
          aadhaarFields,
          status: 'pending'
        }
      });
    } catch (e) { next(e); }
  }
);

// Farmer: Get own lands
router.get('/mine', auth, async (req, res, next) => {
  try {
    const lands = await Land.find({ owner: req.user._id }).populate('owner', 'name email phone role').sort({ createdAt: -1 });
    const items = lands.map(l => ({ ...l.toObject(), owner: maskContact(l.owner), status: l.verification?.isVerified ? 'verified' : 'pending' }));
    res.json({ items });
  } catch (e) { next(e); }
});

// Public/Farmer/Supplier: Nearby lands (non-admins see only integrationReady = verified or adminOverride)
router.get(
  '/nearby',
  auth,
  query('lat').optional().isFloat({ min: -90, max: 90 }),
  query('lng').optional().isFloat({ min: -180, max: 180 }),
  query('radiusMeters').optional().isInt({ min: 1 }),
  query('district').optional().isString(),
  query('state').optional().isString(),
  validate,
  async (req, res, next) => {
    try {
      const { lat, lng, radiusMeters, district, state } = req.query;
      const filter = {};
      const isAdmin = req.user.role === 'admin';
      if (!isAdmin) filter.$or = [{ 'verification.isVerified': true }, { 'verification.adminOverride': true }];

      if (lat !== undefined && lng !== undefined && radiusMeters !== undefined) {
        filter.geo = {
          $near: {
            $geometry: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
            $maxDistance: Number(radiusMeters)
          }
        };
      }
      if (district) filter.location = { ...(filter.location || {}), $regex: new RegExp(district, 'i') };
      if (state) filter.location = { ...(filter.location || {}), $regex: new RegExp(state, 'i') };

      const lands = await Land.find(filter).limit(100).populate('owner', 'name email phone role').sort({ createdAt: -1 });
      const items = lands.map(l => ({ ...l.toObject(), owner: maskContact(l.owner), status: l.verification?.isVerified ? 'verified' : 'pending' }));
      res.json({ items });
    } catch (e) { next(e); }
  }
);

// Admin: Verify land
router.patch(
  '/:id/verify',
  auth,
  restrictTo('admin'),
  param('id').isMongoId(),
  body('verified').isBoolean(),
  body('override').optional().isBoolean(),
  body('notes').optional().isString(),
  validate,
  async (req, res, next) => {
    try {
      const { verified, notes, override } = req.body;
      const update = {
        verification: {
          isVerified: Boolean(verified),
          verifiedAt: verified ? new Date() : undefined,
          verifiedBy: req.user._id,
          notes,
          adminOverride: typeof override === 'boolean' ? Boolean(override) : undefined
        }
      };
      const land = await Land.findByIdAndUpdate(req.params.id, update, { new: true }).populate('owner', 'name email phone role');
      if (!land) return res.status(404).json({ error: 'not_found' });
      const owner = maskContact(land.owner);
      // Notification: land verification result
      await Notification.create({
        user: land.owner._id,
        type: 'land_verified',
        title: verified ? 'Land verified' : 'Land verification updated',
        body: verified ? 'Your land has been verified and is ready for integrations.' : 'Your land verification status has been updated.'
      });
      res.json({ item: { ...land.toObject(), owner, status: land.verification?.isVerified ? 'verified' : 'pending' } });
    } catch (e) { next(e); }
  }
);

// Admin: Batch OCR confidence-based verification (stub)
router.post('/batch-ocr-verify', auth, restrictTo('admin'), async (req, res, next) => {
  try {
    // Stub: no-op processing; return placeholder result
    res.json({ processed: 0, autoVerified: 0, message: 'Batch OCR verification stub. No changes applied.' });
  } catch (e) { next(e); }
});

export default router;
