import { Router } from 'express';
import bcrypt from 'bcrypt';
import { getDb } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { upload, processUpload } from '../middleware/upload.js';
import path from 'path';

const router = Router();
const SAFE_COLS = 'id,name,email,role,color,avatar,presence,created_at';

router.get('/', authenticate, (req, res) => {
  const users = getDb().prepare(`SELECT ${SAFE_COLS} FROM users ORDER BY name`).all();
  res.json(users);
});

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { name, email, password, role = 'member', color = '#6366f1' } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'name, email, password required' });

    const hash = await bcrypt.hash(password, 12);
    const result = getDb().prepare(
      `INSERT INTO users (name, email, password, role, color) VALUES (?, ?, ?, ?, ?)`
    ).run(name, email.toLowerCase().trim(), hash, role, color);

    const user = getDb().prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`).get(result.lastInsertRowid);
    res.status(201).json(user);
  } catch (err) {
    if (err.message?.includes('UNIQUE')) return res.status(409).json({ error: 'Email already registered' });
    next(err);
  }
});

router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.user.id !== id && req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const allowed = ['name', 'color'];
    if (req.user.role === 'admin') allowed.push('role', 'email');

    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    if (!Object.keys(updates).length) return res.status(400).json({ error: 'No valid fields to update' });

    const set = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    getDb().prepare(`UPDATE users SET ${set} WHERE id = ?`).run(...Object.values(updates), id);

    const user = getDb().prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`).get(id);
    res.json(user);
  } catch (err) { next(err); }
});

router.patch('/:id/presence', authenticate, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.user.id !== id && req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const { presence } = req.body;
    if (!['home', 'away', 'unknown'].includes(presence)) return res.status(400).json({ error: 'Invalid presence value' });

    getDb().prepare('UPDATE users SET presence = ? WHERE id = ?').run(presence, id);
    res.json({ ok: true, presence });
  } catch (err) { next(err); }
});

router.post('/:id/avatar', authenticate, upload.single('photo'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.user.id !== id && req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const filename = await processUpload(req.file.buffer, req.file.originalname);
    getDb().prepare('UPDATE users SET avatar = ? WHERE id = ?').run(filename, id);
    res.json({ avatar_url: `/uploads/${filename}` });
  } catch (err) { next(err); }
});

router.delete('/:id', authenticate, requireAdmin, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });
    getDb().prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Admin: reset another user's password
router.post('/:id/reset-password', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { new_password } = req.body;
    if (!new_password || new_password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const hash = await bcrypt.hash(new_password, 12);
    getDb().prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
