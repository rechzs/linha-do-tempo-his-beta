import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { openMediaStorage } from './media-storage.mjs';

const mappingsPath = process.argv[2];
if (!mappingsPath) throw new Error('Informe o manifesto JSON de imagens.');
const directory = new URL('../public/media/', import.meta.url);
const output = new URL('../public/media.json', import.meta.url);
const entries = JSON.parse(await readFile(new URL('../public/events.json', import.meta.url), 'utf8'));
const ids = new Set(entries.map(entry => entry.id));
const mappings = JSON.parse(await readFile(mappingsPath, 'utf8'));
if (!Array.isArray(mappings)) throw new Error('O manifesto deve ser uma lista.');
for (const { eventId, key, alt, width, height, caption, milestone } of mappings) {
  if (!ids.has(eventId) || !/^[a-z0-9_-]+\.(avif|webp|png|jpe?g)$/.test(key) ||
      typeof alt !== 'string' || !alt.trim() || !Number.isSafeInteger(width) || width < 1 ||
      !Number.isSafeInteger(height) || height < 1 || (caption != null && typeof caption !== 'string') ||
      (milestone != null && (typeof milestone !== 'string' || !milestone.trim()))) {
    throw new Error('Vínculo de imagem inválido.');
  }
}
const result = Object.create(null);
await mkdir(directory, { recursive: true });
const storage = openMediaStorage();
try {
  for (const { eventId, key, alt, width, height, caption, milestone } of mappings) {
    const bytes = await storage.read(key);
    const digest = createHash('sha256').update(bytes).digest('hex');
    const file = digest + key.slice(key.lastIndexOf('.'));
    await writeFile(new URL(file, directory), bytes);
    (result[eventId] ??= []).push({ path: '/media/' + file, alt, width, height, caption, milestone });
  }
  const temporary = new URL('../public/media.json.tmp', import.meta.url);
  await writeFile(temporary, JSON.stringify(result));
  await rename(temporary, output);
  console.log(mappings.length, 'imagens sincronizadas.');
} finally {
  storage.close();
}
