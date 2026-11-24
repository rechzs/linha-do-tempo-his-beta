import { randomBytes } from 'node:crypto';
import pg from 'pg';

const direct = process.env.DATABASE_URL_UNPOOLED;
const pooled = process.env.DATABASE_URL;
if (!direct || !pooled) throw new Error('Configuração Neon incompleta.');
const role = 'history_timeline_reader';
const url = new URL(pooled);
const password = randomBytes(32).toString('hex');
const client = new pg.Client({ connectionString: direct, connectionTimeoutMillis: 10000 });
await client.connect();
try {
  await client.query('BEGIN');
  await client.query(`CREATE ROLE ${role} LOGIN PASSWORD '${password}'`);
  await client.query(`GRANT USAGE ON SCHEMA timeline TO ${role}`);
  await client.query(`GRANT SELECT ON timeline.catalog_entry TO ${role}`);
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  console.error('Falha provisionando o leitor do catálogo:', error.code ?? 'desconhecida');
  process.exitCode = 1;
} finally {
  await client.end();
}
if (!process.exitCode) {
  url.username = role;
  url.password = password;
  url.searchParams.set('sslmode', 'verify-full');
  process.stdout.write(url.toString());
}
