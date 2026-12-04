import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import pg from 'pg';
import { studyChapterByEvent, timelineEvents } from './public/catalog-events.js';
import { createStudyApi } from './study-api.mjs';
import { createRealtime, rawSql } from '@neon/realtime/server';

const catalogQuery = `SELECT id, parent_id, title, level, source_line, lines
  FROM timeline.catalog_entry ORDER BY position`;

const mediaTypes = { avif: 'image/avif', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' };
const routes = new Map();
let catalogEntries = [];
let studyEventChapters = new Map();
let datedCatalog = [];
const studyEnabled = process.env.STUDY_ENABLED === 'true' && Boolean(process.env.STUDY_DATABASE_URL);
const studyExplanations = JSON.parse(await readFile(new URL('./public/explanations.json', import.meta.url), 'utf8'));
const studyIllustrations = JSON.parse(await readFile(new URL('./public/illustrations.json', import.meta.url), 'utf8'));
const mediaByEntry = JSON.parse(await readFile(new URL('./public/media.json', import.meta.url), 'utf8').catch(error => {
  if (error.code === 'ENOENT') return '{}';
  throw error;
}));

function setCatalog(entries) {
  const catalog = entries.map(entry => Object.hasOwn(mediaByEntry, entry.id)
    ? { ...entry, media: mediaByEntry[entry.id] } : entry);
  catalogEntries = catalog;
  datedCatalog = timelineEvents(catalog);
  studyEventChapters = studyChapterByEvent(catalog, datedCatalog);
  const previewChapters = new Set(catalog.filter(entry => entry.level === 1 && /^\d+\./.test(entry.title))
    .slice(0, 5).map(entry => entry.id));
  const isPreview = id => previewChapters.has(studyEventChapters.get(id));
  const metadata = ({ id, parent, title, level, sourceLine, lines, inline }) => ({
    id, parent, title, level, sourceLine, inline, lines: [], restricted: true,
    ...(lines.some(line => line.trim()) ? { hasReading: true } : {}),
  });
  let publicEntries = catalog;
  if (studyEnabled) {
    const known = new Set(catalog.map(entry => entry.id));
    publicEntries = catalog.map(entry => isPreview(entry.id) ? entry : metadata(entry));
    publicEntries.push(...datedCatalog.filter(entry => !isPreview(entry.id) && !known.has(entry.id)).map(metadata));
  }
  const entriesBytes = Buffer.from(JSON.stringify(publicEntries));
  if (!routes.get('/events.json')?.variants.get(null).bytes.equals(entriesBytes)) {
    setRoute('/events.json', entriesBytes, 'application/json; charset=utf-8');
  }
  if (studyEnabled) {
    for (const [path, records] of [['/explanations.json', studyExplanations], ['/illustrations.json', studyIllustrations]]) {
      const visible = Object.fromEntries(Object.entries(records).filter(([id]) => isPreview(id)));
      const bytes = Buffer.from(JSON.stringify(visible));
      if (!routes.get(path)?.variants.get(null).bytes.equals(bytes)) setRoute(path, bytes, 'application/json; charset=utf-8');
    }
  }
}

async function addRoute(path, file, type, compress = true) {
  const body = await readFile(new URL(file, import.meta.url));
  setRoute(path, body, type, compress);
}

function setRoute(path, body, type, compress = true) {
  const representations = [[null, body]];
  if (compress) representations.push(['br', brotliCompressSync(body)], ['gzip', gzipSync(body)]);
  const fingerprint = /^\/media\/([a-f0-9]{64})\.[a-z]+$/.exec(path)?.[1];
  const immutable = fingerprint && createHash('sha256').update(body).digest('hex') === fingerprint;
  routes.set(path, {
    type,
    cacheControl: immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
    variants: new Map(representations.map(([encoding, bytes]) => [
      encoding, { bytes, etag: '"' + createHash('sha256').update(bytes).digest('base64url') + '"' },
    ])),
  });
}

async function refreshCatalog() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 5000, query_timeout: 5000 });
  try {
    const { rows } = await pool.query(`
      SELECT id, parent_id AS parent, title, level, source_line AS "sourceLine", lines
      FROM timeline.catalog_entry ORDER BY position
    `);
    if (!rows.length) throw new Error('Catálogo vazio');
    setCatalog(rows);
    console.info('Catálogo Postgres:', rows.length, 'seções');
  } catch {
    console.warn('Catálogo Postgres indisponível. Cópia local em uso.');
  } finally {
    await pool.end();
  }
}

async function watchCatalog() {
  let realtime;
  let stopped = false;
  const retry = () => {
    if (stopped) return;
    stopped = true;
    realtime?.close();
    process.removeListener('SIGTERM', close);
    console.warn('Assinatura Realtime indisponível. Nova tentativa em 30 segundos.');
    setTimeout(watchCatalog, 30_000).unref();
  };
  const close = () => {
    stopped = true;
    realtime?.close();
    server.close();
  };
  try {
    const db = decodeURIComponent(new URL(process.env.DATABASE_URL).pathname.slice(1));
    realtime = createRealtime({ url: process.env.NEON_REALTIME_URL, secret: process.env.NEON_REALTIME_SECRET, db });
    process.once('SIGTERM', close);
    const subscription = await realtime.subscribe(rawSql(catalogQuery, []));
    subscription.onStateChange(state => { if (state.status === 'error') retry(); });
    const apply = ({ data, status }) => {
      if (status !== 'live' || !data?.length || !data.every(row => Array.isArray(row.lines))) return;
      setCatalog(data.map(row => ({
        id: row.id, parent: row.parent_id, title: row.title, level: row.level,
        sourceLine: row.source_line, lines: row.lines,
      })));
      console.info('Catálogo Realtime:', data.length, 'seções');
    };
    subscription.onChange(apply);
    apply(subscription.getSnapshot());
    if (subscription.getState().status === 'error') retry();
  } catch {
    retry();
  }
}

const audioFiles = ['button1', 'button2', 'error', 'missioncomplete', 'sf6', 'start'];
await Promise.all([
  ...audioFiles.map(name => addRoute('/audio/' + name + '.m4a', './public/audio/' + name + '.m4a', 'audio/mp4', false)),
  ...['xp', 'acerto', 'errou'].map(name => addRoute('/audio/' + name + '.wav', './public/audio/' + name + '.wav', 'audio/wav', false)),
  addRoute('/', './public/index.html', 'text/html; charset=utf-8'),
  addRoute('/study-ui.js', './dist/study-ui.js', 'text/javascript; charset=utf-8'),
  addRoute('/study-ui.css', './dist/study-ui.css', 'text/css; charset=utf-8'),
  addRoute('/study.css', './public/study.css', 'text/css; charset=utf-8'),
  addRoute('/study.js', './public/study.js', 'text/javascript; charset=utf-8'),
  addRoute('/study-attempt.js', './dist/study-attempt.js', 'text/javascript; charset=utf-8'),
  addRoute('/timeline.css', './public/timeline.css', 'text/css; charset=utf-8'),
  addRoute('/historical-core.js', './dist/historical-core.js', 'text/javascript; charset=utf-8'),
  addRoute('/historical-content.js', './public/historical-content.js', 'text/javascript; charset=utf-8'),
  addRoute('/catalog-events.js', './public/catalog-events.js', 'text/javascript; charset=utf-8'),
  ...(!studyEnabled ? [
    addRoute('/explanations.json', './public/explanations.json', 'application/json; charset=utf-8'),
    addRoute('/illustrations.json', './public/illustrations.json', 'application/json; charset=utf-8'),
  ] : []),
  addRoute('/timeline.js', './public/timeline.js', 'text/javascript; charset=utf-8'),
  addRoute('/campaign.js', './public/campaign.js', 'text/javascript; charset=utf-8'),
  addRoute('/phaser.js', './node_modules/phaser/dist/phaser.min.js', 'text/javascript; charset=utf-8'),
  addRoute('/sw.js', './public/sw.js', 'text/javascript; charset=utf-8'),
  readFile(new URL('./public/events.json', import.meta.url), 'utf8').then(data => setCatalog(JSON.parse(data))),
]);

const media = await readdir(new URL('./public/media/', import.meta.url)).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
});
for (const name of media) {
  const match = /^[a-z0-9_-]+\.(avif|webp|png|jpg|jpeg)$/.exec(name);
  if (match) await addRoute('/media/' + name, './public/media/' + name, mediaTypes[match[1]], false);
}

const studyApi = studyEnabled
  ? await createStudyApi({
      connectionString: process.env.STUDY_DATABASE_URL,
      unlockEmail: process.env.ILLUMINATTI_USER,
      maxQuestions: process.env.STUDY_LESSON_LIMIT,
      estimatedDuration: process.env.STUDY_LESSON_SECONDS,
      desiredRetention: process.env.STUDY_RETENTION === undefined ? undefined : Number(process.env.STUDY_RETENTION),
      identity: process.env.STUDY_AUTH_ORIGIN ? {
        origin: process.env.STUDY_AUTH_ORIGIN,
        secret: process.env.STUDY_AUTH_SECRET,
      } : undefined,
      chapterForEvent: id => studyEventChapters.get(id),
      readChapter(id) {
        const start = catalogEntries.findIndex(entry => entry.id === id && entry.level === 1);
        if (start === -1) return null;
        const end = catalogEntries.findIndex((entry, index) => index > start && entry.level === 1);
        const originals = catalogEntries.slice(start, end === -1 ? undefined : end);
        const ids = new Set(originals.map(entry => entry.id));
        const generated = datedCatalog.filter(entry => !ids.has(entry.id) && studyEventChapters.get(entry.id) === id);
        return [...originals, ...generated].map(entry => ({
          ...entry,
          lines: studyExplanations[entry.id] ?? entry.lines,
          media: studyIllustrations[entry.id] ?? entry.media?.filter(item => !item.milestone || entry.inline),
        }));
      },
    })
  : null;

const server = createServer((request, response) => {
  response.setHeader('Content-Security-Policy', [
    "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:",
    "connect-src 'self'", "media-src 'self'", "worker-src 'self'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'",
  ].join('; '));
  response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (request.socket.encrypted || request.headers['x-forwarded-proto'] === 'https') {
    response.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  const finish = (status, body) => {
    response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : body);
  };
  const path = request.url.split('?', 1)[0];
  if (path.startsWith('/api/study/')) {
    if (studyApi) return void studyApi(request, response, path);
    return finish(404, 'Estudo indisponível');
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return finish(405, 'Método indisponível');
  }
  if (path === '/world' || path === '/world/') {
    response.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' });
    return response.end();
  }
  if (path === '/healthz') return finish(200, 'ok');
  const route = routes.get(path);
  if (!route) return finish(404, 'Página indisponível');

  const rates = new Map(String(request.headers['accept-encoding'] ?? '').split(',').map(item => {
    const [name, ...parameters] = item.trim().toLowerCase().split(';');
    const quality = parameters.find(parameter => parameter.trim().startsWith('q='));
    return [name, quality ? Number(quality.trim().slice(2)) : 1];
  }));
  const encoding = ['br', 'gzip'].filter(name => route.variants.has(name) && (rates.get(name) ?? rates.get('*') ?? 0) > 0)
    .sort((a, b) => (rates.get(b) ?? rates.get('*')) - (rates.get(a) ?? rates.get('*')))[0] ?? null;
  const { bytes, etag } = route.variants.get(encoding);
  response.setHeader('Vary', 'Accept-Encoding');
  response.setHeader('ETag', etag);
  response.setHeader('Cache-Control', route.cacheControl);
  if (encoding) response.setHeader('Content-Encoding', encoding);
  if (String(request.headers['if-none-match'] ?? '').split(/,\s*/).some(tag => tag === '*' || tag.replace(/^W\//, '') === etag)) {
    response.writeHead(304);
    return response.end();
  }
  if (route.type.startsWith('audio/')) {
    response.setHeader('Accept-Ranges', 'bytes');
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
    if (request.method === 'GET' && range && (!request.headers['if-range'] || request.headers['if-range'] === etag)) {
      const start = Number(range[1]);
      const end = range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
      if (start > end) {
        response.writeHead(416, { 'Content-Range': 'bytes */' + bytes.length });
        return response.end();
      }
      response.writeHead(206, {
        'Content-Type': route.type, 'Content-Length': end - start + 1,
        'Content-Range': 'bytes ' + start + '-' + end + '/' + bytes.length,
      });
      return response.end(bytes.subarray(start, end + 1));
    }
  }
  response.writeHead(200, { 'Content-Type': route.type, 'Content-Length': bytes.length });
  response.end(request.method === 'HEAD' ? undefined : bytes);
});

server.requestTimeout = 10_000;
server.headersTimeout = 5_000;
server.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
async function verifyPublishedCatalog(attempt = 1) {
  try {
    const endpoint = new URL(process.env.CATALOG_CHECK_URL);
    if (endpoint.protocol !== 'https:' || !endpoint.hostname.endsWith('.aws.neon.tech')) throw new Error('Endpoint inválido.');
    const response = await fetch(endpoint, {
      headers: { 'x-secret': process.env.CATALOG_CHECK_SECRET },
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      console.warn('Verificação Neon Function: HTTP', response.status);
      throw new Error('Validação recusada.');
    }
    const { healthy, sections } = await response.json();
    if (healthy !== true || !Number.isSafeInteger(sections) || sections < 1) throw new Error('Catálogo inválido.');
    console.info('Verificação Neon Function:', sections, 'seções íntegras');
  } catch (error) {
    console.warn('Verificação Neon Function indisponível:', error.name);
    if (attempt < 3) setTimeout(() => verifyPublishedCatalog(attempt + 1), 5000 * attempt).unref();
  }
}
if (process.env.CATALOG_CHECK_URL && process.env.CATALOG_CHECK_SECRET) void verifyPublishedCatalog();
if (process.env.DATABASE_URL) {
  void refreshCatalog();
  setInterval(refreshCatalog, 300_000).unref();
  if (process.env.NEON_REALTIME_URL && process.env.NEON_REALTIME_SECRET) void watchCatalog();
}
