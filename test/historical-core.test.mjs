import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createHistoricalCatalog } from '../dist/historical-core.js';
import { timelineEvents } from '../public/catalog-events.js';

const raw = JSON.parse(await readFile(new URL('../public/events.json', import.meta.url)));
const events = timelineEvents(raw);
const catalog = createHistoricalCatalog(events);

test('the catalog preserves all chapter boundaries and neighboring event IDs', () => {
  assert.deepEqual(catalog.chapters.flatMap(chapter => chapter.events), events);
  for (const [position, event] of events.entries()) {
    assert.deepEqual(catalog.resolve(event.id), {
      event, position, chapterIndex: Math.floor(position / 8), chapterOffset: position % 8,
      earlier: events[position - 1], later: events[position + 1],
    });
  }
  assert.equal(catalog.resolve('ausente').event, events[0]);
});

test('the nearest event handles BCE, exact hits and invalid years', () => {
  assert.match(catalog.nearestTo(-753).title, /Fundação tradicional de Roma/);
  assert.equal(catalog.nearestTo(313).date.label, '313');
  for (const invalid of [0, 1.5, NaN]) assert.equal(catalog.nearestTo(invalid), undefined);
});
