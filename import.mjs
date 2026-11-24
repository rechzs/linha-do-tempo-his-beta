import { readFile, writeFile } from 'node:fs/promises';

const source = process.argv[2];
if (!source) throw new Error('Informe o caminho do Markdown original.');
const markdown = await readFile(source, 'utf8');
const stack = [];
const entries = [];
const used = new Set();
let current;
for (const [index, line] of markdown.split(/\r?\n/).entries()) {
  const heading = /^(#{1,6})\s+(.+)$/.exec(line);
  if (!heading) {
    if (current) current.lines.push(line);
    continue;
  }
  const level = heading[1].length;
  while (stack.length && stack.at(-1).level >= level) stack.pop();
  const title = heading[2].trim();
  const slug = title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entrada';
  const root = stack.find(entry => entry.level === 1);
  const base = root ? root.id.split('-')[0] + '-' + slug : slug;
  let id = base;
  for (let suffix = 2; used.has(id); suffix++) id = base + '-' + suffix;
  used.add(id);
  current = { id, title, level, parent: stack.at(-1)?.id ?? null, sourceLine: index + 1, lines: [] };
  entries.push(current);
  stack.push(current);
}
if (entries.length < 100) throw new Error('O documento não contém a estrutura esperada da cronologia.');
await writeFile(new URL('./public/events.json', import.meta.url), JSON.stringify(entries));
console.log(entries.length + ' seções importadas.');
