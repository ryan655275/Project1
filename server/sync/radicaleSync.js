import { readdirSync, readFileSync, existsSync } from 'fs';
import path from 'path';
import ICAL from 'ical.js';
import { getDb } from '../db.js';

const radicaleDir = process.env.RADICALE_DIR || './data/radicale';

export function syncFromRadicale() {
  if (!existsSync(radicaleDir)) return;

  const db = getDb();
  const upsert = db.prepare(`
    INSERT INTO events (title, start_time, end_time, all_day, description, caldav_uid, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(caldav_uid) DO UPDATE SET
      title       = excluded.title,
      start_time  = excluded.start_time,
      end_time    = excluded.end_time,
      all_day     = excluded.all_day,
      description = excluded.description,
      updated_at  = excluded.updated_at
  `);

  let processed = 0;
  try {
    const collections = readdirSync(radicaleDir, { withFileTypes: true });
    for (const col of collections) {
      if (!col.isDirectory()) continue;
      const colPath = path.join(radicaleDir, col.name);
      const files = readdirSync(colPath).filter(f => f.endsWith('.ics'));
      for (const file of files) {
        try {
          const icsData = readFileSync(path.join(colPath, file), 'utf8');
          const parsed = ICAL.parse(icsData);
          const comp = new ICAL.Component(parsed);
          const vevents = comp.getAllSubcomponents('vevent');
          for (const vevent of vevents) {
            const ev = new ICAL.Event(vevent);
            const uid = ev.uid;
            if (!uid) continue;

            const dtstart = ev.startDate;
            const dtend = ev.endDate;
            const allDay = dtstart?.isDate || false;

            const startIso = dtstart ? dtstart.toJSDate().toISOString() : null;
            const endIso = dtend ? dtend.toJSDate().toISOString() : null;

            upsert.run(ev.summary || '(No title)', startIso, endIso, allDay ? 1 : 0, ev.description || null, uid);
            processed++;
          }
        } catch { /* skip malformed .ics */ }
      }
    }
  } catch { /* radicale dir not ready yet */ }

  if (processed > 0) console.log(`[CalDAV sync] Processed ${processed} events`);
}

export function startSyncSchedule(intervalMs = 5 * 60 * 1000) {
  syncFromRadicale();
  setInterval(syncFromRadicale, intervalMs);
}
