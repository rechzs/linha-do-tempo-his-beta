import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const entries = JSON.parse(await readFile(new URL('../public/events.json', import.meta.url), 'utf8'));
assert(Array.isArray(entries) && entries.length > 0, 'Catálogo vazio');
const original = process.argv[2] ? (await readFile(process.argv[2], 'utf8')).split(/\r?\n/) : null;
const headings = original?.flatMap((line, index) => /^#{1,6}\s+\S/.test(line) ? [index] : []);
if (headings) assert.equal(entries.length, headings.length, 'Seções do Markdown ausentes');

const ids = new Set();
const ancestors = [];
let previousLine = 0;
for (const [index, entry] of entries.entries()) {
  assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id) && !ids.has(entry.id), 'ID inválido ou duplicado');
  ids.add(entry.id);
  assert(Number.isInteger(entry.level) && entry.level >= 1 && entry.level <= 6, 'Nível inválido');
  assert(Number.isInteger(entry.sourceLine) && entry.sourceLine > previousLine, 'Referência de linha inválida');
  assert(typeof entry.title === 'string' && entry.title.trim(), 'Título ausente');
  assert(Array.isArray(entry.lines) && entry.lines.every(line => typeof line === 'string'), 'Texto inválido');
  while (ancestors.length && ancestors.at(-1).level >= entry.level) ancestors.pop();
  assert.equal(entry.parent, ancestors.at(-1)?.id ?? null, 'Hierarquia inválida');
  ancestors.push(entry);
  previousLine = entry.sourceLine;
  if (original) {
    const line = headings[index];
    const [, marks, title] = /^(#{1,6})\s+(.+)$/.exec(original[line]);
    assert.equal(entry.sourceLine, line + 1);
    assert.equal(entry.level, marks.length);
    assert.equal(entry.title, title.trim());
    assert.deepEqual(entry.lines, original.slice(line + 1, headings[index + 1]));
  }
}

const media = JSON.parse(await readFile(new URL('../public/media.json', import.meta.url), 'utf8').catch(error => {
  if (error.code === 'ENOENT') return '{}';
  throw error;
}));
let images = 0;
for (const [id, imagesOfEntry] of Object.entries(media)) {
  assert(ids.has(id) && Array.isArray(imagesOfEntry), 'Imagem sem seção válida');
  for (const image of imagesOfEntry) {
    const match = /^\/media\/([a-f0-9]{64})\.(avif|webp|png|jpe?g)$/.exec(image.path);
    assert(match && image.alt?.trim(), 'Imagem sem nome verificável ou descrição');
    const bytes = await readFile(new URL('../public' + image.path, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), match[1], 'Imagem divergente');
    images++;
  }
}
console.log(entries.length, 'seções verificadas e', images, 'imagens verificadas' + (original ? ' contra o Markdown e os arquivos locais' : ''));

const illustrations = JSON.parse(await readFile(new URL('../public/illustrations.json', import.meta.url), 'utf8'));
const { timelineEvents } = await import('../public/catalog-events.js');
const visibleEvents = timelineEvents(entries);
const visibleIds = new Set(visibleEvents.map(entry => entry.id));
for (const [id, curated] of Object.entries(illustrations)) {
  assert(visibleIds.has(id), 'Ilustração associada a um evento ausente: ' + id);
  assert(Array.isArray(curated) && curated.length, 'Evento sem ilustração no manifesto: ' + id);
  for (const image of curated) {
    const match = /^\/media\/([a-f0-9]{64})\.(avif|webp|png|jpe?g)$/.exec(image.path);
    assert(match && image.alt?.trim() && image.caption?.trim() && image.credit?.trim(), 'Crédito ou descrição ausente: ' + id);
    assert.equal(new URL(image.sourceUrl).protocol, 'https:', 'Link de origem inválido: ' + id);
    if (image.licenseUrl) assert.equal(new URL(image.licenseUrl).protocol, 'https:');
    assert(Number.isSafeInteger(image.width) && image.width > 0 && Number.isSafeInteger(image.height) && image.height > 0);
    const bytes = await readFile(new URL('../public' + image.path, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), match[1], 'Ilustração divergente: ' + id);
  }
}
const covered = Object.keys(illustrations).length;
console.log(covered + ' de ' + visibleEvents.length + ' eventos com ilustração referenciada');
if (process.env.REQUIRE_FULL_ILLUSTRATION_COVERAGE === '1') assert.equal(covered, visibleEvents.length);
const explanations = JSON.parse(await readFile(new URL('../public/explanations.json', import.meta.url), 'utf8'));
for (const [id, paragraphs] of Object.entries(explanations)) {
  assert(visibleIds.has(id), 'Revisão associada a um evento ausente: ' + id);
  assert(Array.isArray(paragraphs) && paragraphs.length && paragraphs.every(line => typeof line === 'string' && line.trim()), 'Texto de revisão inválido: ' + id);
}
console.log(Object.keys(explanations).length + ' de ' + visibleEvents.length + ' eventos com texto revisado');
