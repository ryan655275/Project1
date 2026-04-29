import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import { dirname } from 'path';

let db;

export function getDb() {
  if (!db) throw new Error('DB not initialized. Call initDb() first.');
  return db;
}

export function initDb(dbPath) {
  mkdirSync(dirname(dbPath), { recursive: true });
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  createTables();
  return db;
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT    NOT NULL,
      email      TEXT    NOT NULL UNIQUE,
      password   TEXT    NOT NULL,
      role       TEXT    NOT NULL DEFAULT 'member',
      color      TEXT    NOT NULL DEFAULT '#6366f1',
      avatar     TEXT,
      presence   TEXT    NOT NULL DEFAULT 'unknown',
      created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT NOT NULL,
      start_time  TEXT NOT NULL,
      end_time    TEXT,
      all_day     INTEGER NOT NULL DEFAULT 0,
      description TEXT,
      user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
      caldav_uid  TEXT UNIQUE,
      recurrence  TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS task_lists (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      position   INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      list_id      INTEGER NOT NULL REFERENCES task_lists(id) ON DELETE CASCADE,
      title        TEXT    NOT NULL,
      description  TEXT,
      completed    INTEGER NOT NULL DEFAULT 0,
      user_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
      due_date     TEXT,
      priority     TEXT    NOT NULL DEFAULT 'normal',
      position     INTEGER NOT NULL DEFAULT 0,
      photo_path   TEXT,
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT    NOT NULL,
      body        TEXT,
      color       TEXT    NOT NULL DEFAULT 'yellow',
      pinned      INTEGER NOT NULL DEFAULT 0,
      expires_at  TEXT,
      user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
      photo_path  TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Seed default settings if not present
  const insertSetting = db.prepare(
    `INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`
  );
  insertSetting.run('family_name', 'Our Family');
  insertSetting.run('accent_color', '#6366f1');
  insertSetting.run('weather_lat', '');
  insertSetting.run('weather_lon', '');
  insertSetting.run('weather_location_name', '');

  // Seed default task lists
  const listCount = db.prepare('SELECT COUNT(*) as n FROM task_lists').get();
  if (listCount.n === 0) {
    const insertList = db.prepare(
      `INSERT INTO task_lists (name, position) VALUES (?, ?)`
    );
    insertList.run('Chores', 0);
    insertList.run('Groceries', 1);
    insertList.run('General', 2);
  }
}
