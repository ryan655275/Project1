import { Router } from 'express';
import { getDb } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, (req, res) => {
  const { start, end } = req.query;
  let sql = `
    SELECT e.*, u.name as user_name, u.color as user_color
    FROM events e
    LEFT JOIN users u ON e.user_id = u.id
  `;
  const params = [];
  if (start && end) {
    sql += ' WHERE e.start_time >= ? AND e.start_time <= ?';
    params.push(start, end);
  }
  sql += ' ORDER BY e.start_time';
  res.json(getDb().prepare(sql).all(...params));
});

router.post('/', authenticate, (req, res, next) => {
  try {
    const { title, start_time, end_time, all_day = 0, description, user_id, recurrence } = req.body;
    if (!title || !start_time) return res.status(400).json({ error: 'title and start_time required' });

    const result = getDb().prepare(`
      INSERT INTO events (title, start_time, end_time, all_day, description, user_id, recurrence)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(title, start_time, end_time || null, all_day ? 1 : 0, description || null, user_id || null, recurrence || null);

    const event = getDb().prepare(`
      SELECT e.*, u.name as user_name, u.color as user_color
      FROM events e LEFT JOIN users u ON e.user_id = u.id
      WHERE e.id = ?
    `).get(result.lastInsertRowid);
    res.status(201).json(event);
  } catch (err) { next(err); }
});

router.patch('/:id', authenticate, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const fields = ['title', 'start_time', 'end_time', 'all_day', 'description', 'user_id', 'recurrence'];
    const updates = {};
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }
    if (!Object.keys(updates).length) return res.status(400).json({ error: 'No fields to update' });

    updates.updated_at = new Date().toISOString();
    const set = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    getDb().prepare(`UPDATE events SET ${set} WHERE id = ?`).run(...Object.values(updates), id);

    const event = getDb().prepare(`
      SELECT e.*, u.name as user_name, u.color as user_color
      FROM events e LEFT JOIN users u ON e.user_id = u.id
      WHERE e.id = ?
    `).get(id);
    res.json(event);
  } catch (err) { next(err); }
});

router.delete('/:id', authenticate, (req, res, next) => {
  try {
    getDb().prepare('DELETE FROM events WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
