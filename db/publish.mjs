import { readFile } from 'node:fs/promises';
import pg from 'pg';

const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) throw new Error('DATABASE_URL_UNPOOLED é obrigatória.');
const load = path => readFile(new URL(path, import.meta.url), 'utf8');
const entries = JSON.parse(await load('../public/events.json'));
const client = new pg.Client({ connectionString, connectionTimeoutMillis: 10000 });
await client.connect();
try {
  await client.query(await load('./001_timeline.sql'));
  await client.query('BEGIN');
  await client.query(await load('./002_catalog.sql'));
  await client.query('SET CONSTRAINTS ALL IMMEDIATE');
  for (const [position, entry] of entries.entries()) {
    await client.query(`
      INSERT INTO timeline.catalog_entry (id, parent_id, position, title, level, source_line, lines)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (id) DO UPDATE SET parent_id = excluded.parent_id, position = excluded.position,
        title = excluded.title, level = excluded.level, source_line = excluded.source_line, lines = excluded.lines
    `, [entry.id, entry.parent, position, entry.title, entry.level, entry.sourceLine, entry.lines]);
  }
  await client.query('COMMIT');
  console.log('Postgres:', entries.length, 'seções publicadas.');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  await client.end();
}
