import { Router } from 'express';
import { getDb } from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { upload, processUpload } from '../middleware/upload.js';
import { unlinkSync, existsSync } from 'fs';
import path from 'path';

const router = Router();
const uploadDir = process.env.UPLOAD_DIR || './data/uploads';

router.get('/', authenticate, (req, res) => {
  const rows = getDb().prepare(`
    SELECT a.*, u.name as user_name, u.color as user_color
    FROM announcements a
    LEFT JOIN users u ON a.user_id = u.id
    ORDER BY a.pinned DESC, a.created_at DESC
  `).all();
  res.json(rows);
});

router.post('/', authenticate, (req, res, next) => {
  try {
    const { title, body, color = 'yellow', pinned = 0, expires_at } = req.body;
    if (!title) return res.status(400).json({ error: 'title required' });

    const result = getDb().prepare(`
      INSERT INTO announcements (title, body, color, pinned, expires_at, user_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(title, body || null, color, pinned ? 1 : 0, expires_at || null, req.user.id);

    res.status(201).json(getDb().prepare(`
      SELECT a.*, u.name as user_name, u.color as user_color
      FROM announcements a LEFT JOIN users u ON a.user_id = u.id WHERE a.id = ?
    `).get(result.lastInsertRowid));
  } catch (err) { next(err); }
});

router.patch('/:id', authenticate, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const ann = getDb().prepare('SELECT * FROM announcements WHERE id = ?').get(id);
    if (!ann) return res.status(404).json({ error: 'Not found' });
    if (ann.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const fields = ['title', 'body', 'color', 'pinned', 'expires_at'];
    const updates = {};
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }
    if (!Object.keys(updates).length) return res.status(400).json({ error: 'No fields to update' });

    updates.updated_at = new Date().toISOString();
    const set = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    getDb().prepare(`UPDATE announcements SET ${set} WHERE id = ?`).run(...Object.values(updates), id);

    res.json(getDb().prepare(`
      SELECT a.*, u.name as user_name, u.color as user_color
      FROM announcements a LEFT JOIN users u ON a.user_id = u.id WHERE a.id = ?
    `).get(id));
  } catch (err) { next(err); }
});

router.delete('/:id', authenticate, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const ann = getDb().prepare('SELECT * FROM announcements WHERE id = ?').get(id);
    if (!ann) return res.status(404).json({ error: 'Not found' });
    if (ann.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (ann.photo_path) {
      const fp = path.join(uploadDir, ann.photo_path);
      if (existsSync(fp)) unlinkSync(fp);
    }
    getDb().prepare('DELETE FROM announcements WHERE id = ?').run(id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.post('/:id/photo', authenticate, upload.single('photo'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const ann = getDb().prepare('SELECT * FROM announcements WHERE id = ?').get(id);
    if (!ann) return res.status(404).json({ error: 'Not found' });
    if (ann.user_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    if (ann.photo_path) {
      const old = path.join(uploadDir, ann.photo_path);
      if (existsSync(old)) unlinkSync(old);
    }

    const filename = await processUpload(req.file.buffer, req.file.originalname);
    getDb().prepare('UPDATE announcements SET photo_path = ?, updated_at = ? WHERE id = ?').run(filename, new Date().toISOString(), id);
    res.json({ photo_url: `/uploads/${filename}` });
  } catch (err) { next(err); }
});

router.delete('/:id/photo', authenticate, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const ann = getDb().prepare('SELECT * FROM announcements WHERE id = ?').get(id);
    if (!ann) return res.status(404).json({ error: 'Not found' });
    if (ann.user_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    if (ann.photo_path) {
      const fp = path.join(uploadDir, ann.photo_path);
      if (existsSync(fp)) unlinkSync(fp);
      getDb().prepare('UPDATE announcements SET photo_path = NULL WHERE id = ?').run(id);
    }
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
