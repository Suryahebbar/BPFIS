import express from 'express';
import multer from 'multer';

const upload = multer({ dest: 'uploads/' });
const router = express.Router();

router.post('/upload', upload.single('file'), async (req, res) => {
  res.status(201).json({ file: { filename: req.file.filename, mimetype: req.file.mimetype, size: req.file.size, url: `/uploads/${req.file.filename}` } });
});

export default router;
