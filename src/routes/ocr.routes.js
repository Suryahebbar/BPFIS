import express from 'express';
import multer from 'multer';
import { ocrImage, extractTextFromPdf } from '../services/ocr.service.js';

const upload = multer({ dest: 'uploads/' });
const router = express.Router();

router.post('/image', upload.single('file'), async (req, res, next) => {
  try {
    const fs = await import('fs');
    const buffer = fs.readFileSync(req.file.path);
    const text = await ocrImage(buffer);
    res.json({ text });
  } catch (e) { next(e); }
});

router.post('/pdf', upload.single('file'), async (req, res, next) => {
  try {
    const fs = await import('fs');
    const buffer = fs.readFileSync(req.file.path);
    const text = await extractTextFromPdf(buffer);
    res.json({ text });
  } catch (e) { next(e); }
});

export default router;
