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

test('map stage layers resolve reversibly by real catalog event IDs', async () => {
  const { stages, resolveWorldStage } = await import('../dist/world-stages.js');
  assert.equal(new Set(stages.map(stage => stage.id)).size, stages.length);
  assert.ok(stages.every(stage => catalog.has(stage.id)));
  const [early, late] = stages;
  assert.deepEqual(resolveWorldStage(early.id).layers.map(layer => layer.kind), ['cultivation', 'buildings']);
  assert.deepEqual(resolveWorldStage(late.id).layers.map(layer => layer.kind), ['canals', 'buildings']);
  assert.equal(resolveWorldStage(events[0].id), undefined);
  assert.equal(resolveWorldStage(early.id), early);
});

test('the region deep link restores a mapped event and preserves explicit event fragments', async () => {
  const { region, eventForWorldFragment, resolveWorldStage } = await import('../dist/world-stages.js');
  const entry = catalog.resolve(eventForWorldFragment(region.fragment)).event;
  assert.equal(entry.id, region.entryEventId);
  assert.equal(eventForWorldFragment(''), entry.id);
  assert.ok(resolveWorldStage(entry.id));
  const { id } = events.at(-1);
  assert.equal(eventForWorldFragment(id), id);
});

test('the Nile map resolves from its region link and the existing Egypt event', async () => {
  const { regions, eventForWorldFragment, regionForWorldFragment, resolveWorldStage } =
    await import('../dist/world-stages.js');
  const nile = regionForWorldFragment('regiao/vale-do-nilo');
  assert.equal(nile.id, 'vale-do-nilo');
  assert.equal(eventForWorldFragment(nile.fragment), nile.entryEventId);
  assert.equal(regionForWorldFragment(nile.entryEventId), nile);
  assert.equal(regionForWorldFragment(events[0].id, nile.id), nile);
  assert.equal(regionForWorldFragment(nile.entryEventId, 'crescente-fertil'), nile);
  assert.equal(regionForWorldFragment(events[0].id, 'inexistente').id, 'crescente-fertil');
  assert.equal(resolveWorldStage(nile.entryEventId), nile.points[0]);
  assert.ok(regions.flatMap(region => region.points).every(point => catalog.has(point.id)));
});

test('history entries for unmapped events retain either region independently', async () => {
  const { regions, regionContextForHistory, regionForWorldFragment } = await import('../dist/world-stages.js');
  const unmapped = events[0].id;
  for (const region of regions) {
    const context = regionContextForHistory(unmapped, region);
    assert.equal(context, region.id);
    assert.equal(regionForWorldFragment(unmapped, context), region);
    assert.equal(regionContextForHistory(region.entryEventId, region), undefined);
  }
});

test('region loaders provide their own geometry with bounds for their markers', async () => {
  const { regions } = await import('../dist/world-stages.js');
  const landscapes = await Promise.all(regions.map(async region => {
    const { landscape } = await region.loadLandscape();
    assert.ok(region.points.every(({ x, y }) => x >= 0 && y >= 0 && x < landscape.width && y < landscape.height));
    assert.ok(landscape.rivers.every(({ course, name }) => course.length > 1 && name.length > 0));
    return landscape;
  }));
  assert.notDeepEqual(landscapes[0].rivers, landscapes[1].rivers);
});
