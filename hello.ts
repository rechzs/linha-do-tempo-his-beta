import { createHash, timingSafeEqual } from 'node:crypto';
import pg from 'pg';

const secret = process.env.CATALOG_CHECK_SECRET;
if (!secret) throw new Error('CATALOG_CHECK_SECRET é obrigatório.');
const digest = (value: string) => createHash('sha256').update(value).digest();
const expected = digest(secret);
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 5000, query_timeout: 5000 });
pool.on('error', () => console.error('Conexão ociosa do catálogo interrompida.'));

export default {
  async fetch(request: Request): Promise<Response> {
    const supplied = request.headers.get('x-secret');
    const headers = { 'cache-control': 'no-store' };
    if (!supplied || !timingSafeEqual(expected, digest(supplied))) {
      return new Response(null, { status: 401, headers });
    }
    if (request.method !== 'GET' || new URL(request.url).pathname !== '/') {
      return new Response(null, { status: 404, headers });
    }
    try {
      const { rows: [row] } = await pool.query(`
        SELECT count(*)::int AS sections, count(DISTINCT position)::int AS positions,
               min(position) AS first_position, max(position) AS last_position
          FROM timeline.catalog_entry
      `);
      const healthy = row.sections > 0 && row.sections === row.positions &&
        row.first_position === 0 && row.last_position === row.sections - 1;
      return Response.json({ healthy, sections: row.sections }, { headers, status: healthy ? 200 : 503 });
    } catch {
      return Response.json({ healthy: false }, { headers, status: 503 });
    }
  },
};
