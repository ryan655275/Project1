import { Router } from 'express';
import { getDb } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { upload, processUpload } from '../middleware/upload.js';
import { unlinkSync, existsSync } from 'fs';
import path from 'path';

const router = Router();
const uploadDir = process.env.UPLOAD_DIR || './data/uploads';

// Task lists
router.get('/lists', authenticate, (req, res) => {
  res.json(getDb().prepare('SELECT * FROM task_lists ORDER BY position, id').all());
});

router.post('/lists', authenticate, requireAdmin, (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'name required' });
    const max = getDb().prepare('SELECT MAX(position) as m FROM task_lists').get();
    const pos = (max.m ?? -1) + 1;
    const result = getDb().prepare('INSERT INTO task_lists (name, position) VALUES (?, ?)').run(name, pos);
    res.status(201).json(getDb().prepare('SELECT * FROM task_lists WHERE id = ?').get(result.lastInsertRowid));
  } catch (err) { next(err); }
});

router.patch('/lists/:id', authenticate, requireAdmin, (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'name required' });
    getDb().prepare('UPDATE task_lists SET name = ? WHERE id = ?').run(name, Number(req.params.id));
    res.json(getDb().prepare('SELECT * FROM task_lists WHERE id = ?').get(Number(req.params.id)));
  } catch (err) { next(err); }
});

router.delete('/lists/:id', authenticate, requireAdmin, (req, res, next) => {
  try {
    getDb().prepare('DELETE FROM task_lists WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Tasks
router.get('/', authenticate, (req, res) => {
  const { list_id, user_id } = req.query;
  let sql = `
    SELECT t.*, u.name as user_name, u.color as user_color, u.avatar as user_avatar
    FROM tasks t
    LEFT JOIN users u ON t.user_id = u.id
  `;
  const params = [];
  const conditions = [];
  if (list_id) { conditions.push('t.list_id = ?'); params.push(Number(list_id)); }
  if (user_id) { conditions.push('t.user_id = ?'); params.push(Number(user_id)); }
  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
  sql += ' ORDER BY t.completed, t.position, t.id';
  res.json(getDb().prepare(sql).all(...params));
});

router.post('/', authenticate, (req, res, next) => {
  try {
    const { list_id, title, description, user_id, due_date, priority = 'normal' } = req.body;
    if (!list_id || !title) return res.status(400).json({ error: 'list_id and title required' });

    const max = getDb().prepare('SELECT MAX(position) as m FROM tasks WHERE list_id = ?').get(list_id);
    const pos = (max.m ?? -1) + 1;

    const result = getDb().prepare(`
      INSERT INTO tasks (list_id, title, description, user_id, due_date, priority, position)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(list_id, title, description || null, user_id || null, due_date || null, priority, pos);

    res.status(201).json(getDb().prepare(`
      SELECT t.*, u.name as user_name, u.color as user_color, u.avatar as user_avatar
      FROM tasks t LEFT JOIN users u ON t.user_id = u.id WHERE t.id = ?
    `).get(result.lastInsertRowid));
  } catch (err) { next(err); }
});

router.patch('/:id', authenticate, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const fields = ['title', 'description', 'completed', 'user_id', 'due_date', 'priority', 'position', 'list_id'];
    const updates = {};
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }
    if (!Object.keys(updates).length) return res.status(400).json({ error: 'No fields to update' });

    updates.updated_at = new Date().toISOString();
    const set = Object.keys(updates).map(k => `${k} = ?`).join(', ');
    getDb().prepare(`UPDATE tasks SET ${set} WHERE id = ?`).run(...Object.values(updates), id);

    res.json(getDb().prepare(`
      SELECT t.*, u.name as user_name, u.color as user_color, u.avatar as user_avatar
      FROM tasks t LEFT JOIN users u ON t.user_id = u.id WHERE t.id = ?
    `).get(id));
  } catch (err) { next(err); }
});

router.delete('/:id', authenticate, (req, res, next) => {
  try {
    const task = getDb().prepare('SELECT photo_path FROM tasks WHERE id = ?').get(Number(req.params.id));
    if (task?.photo_path) {
      const fp = path.join(uploadDir, task.photo_path);
      if (existsSync(fp)) unlinkSync(fp);
    }
    getDb().prepare('DELETE FROM tasks WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.post('/:id/photo', authenticate, upload.single('photo'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const task = getDb().prepare('SELECT photo_path FROM tasks WHERE id = ?').get(id);
    if (task?.photo_path) {
      const old = path.join(uploadDir, task.photo_path);
      if (existsSync(old)) unlinkSync(old);
    }

    const filename = await processUpload(req.file.buffer, req.file.originalname);
    getDb().prepare('UPDATE tasks SET photo_path = ?, updated_at = ? WHERE id = ?').run(filename, new Date().toISOString(), id);
    res.json({ photo_url: `/uploads/${filename}` });
  } catch (err) { next(err); }
});

router.delete('/:id/photo', authenticate, (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const task = getDb().prepare('SELECT photo_path FROM tasks WHERE id = ?').get(id);
    if (task?.photo_path) {
      const fp = path.join(uploadDir, task.photo_path);
      if (existsSync(fp)) unlinkSync(fp);
      getDb().prepare('UPDATE tasks SET photo_path = NULL WHERE id = ?').run(id);
    }
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
