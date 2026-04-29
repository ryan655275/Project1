import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { mkdirSync } from 'fs';

import { initDb } from './db.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import { startSyncSchedule } from './sync/radicaleSync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || './data/family.db';
const UPLOAD_DIR = process.env.UPLOAD_DIR || './data/uploads';

mkdirSync(path.dirname(DB_PATH), { recursive: true });
mkdirSync(UPLOAD_DIR, { recursive: true });

initDb(DB_PATH);
startSyncSchedule();

const app = express();
app.use(cors());
app.use(express.json());

// Static uploads
app.use('/uploads', express.static(path.resolve(UPLOAD_DIR)));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/settings', settingsRoutes);

// Serve React app in production
const distPath = path.join(ROOT, 'client', 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Family Dashboard running at http://localhost:${PORT}`);
});
