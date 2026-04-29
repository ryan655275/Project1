import multer from 'multer';
import path from 'path';
import { mkdirSync } from 'fs';
import sharp from 'sharp';
import { randomBytes } from 'crypto';

const uploadDir = process.env.UPLOAD_DIR || './data/uploads';
mkdirSync(uploadDir, { recursive: true });

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

export async function processUpload(buffer, originalname) {
  const ext = '.jpg';
  const filename = randomBytes(12).toString('hex') + ext;
  const outPath = path.join(uploadDir, filename);

  await sharp(buffer)
    .resize({ width: 1200, withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .toFile(outPath);

  return filename;
}
