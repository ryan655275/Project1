import { Router } from 'express';
import { getDb } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, (req, res) => {
  const rows = getDb().prepare('SELECT key, value FROM settings').all();
  const obj = Object.fromEntries(rows.map(r => [r.key, r.value]));
  res.json(obj);
});

router.patch('/', authenticate, requireAdmin, (req, res, next) => {
  try {
    const allowed = ['family_name', 'accent_color', 'weather_lat', 'weather_lon', 'weather_location_name'];
    const upsert = getDb().prepare(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`);

    const updated = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        upsert.run(key, String(req.body[key]));
        updated[key] = req.body[key];
      }
    }

    if (!Object.keys(updated).length) return res.status(400).json({ error: 'No valid settings provided' });
    res.json(updated);
  } catch (err) { next(err); }
});

export default router;
