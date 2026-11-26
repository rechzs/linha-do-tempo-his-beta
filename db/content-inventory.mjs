import { readFile } from 'node:fs/promises';
import { timelineEvents } from '../public/catalog-events.js';

const [sections, explanations, illustrations, legacyMedia] = await Promise.all(
  ['events', 'explanations', 'illustrations', 'media'].map(async name =>
    JSON.parse(await readFile(new URL(`../public/${name}.json`, import.meta.url), 'utf8'))),
);
const cards = timelineEvents(sections);
const sectionsById = new Map(sections.map(section => [section.id, section]));
const cardIds = new Set(cards.map(card => card.id));
const metadataFields = [
  'originalTitle', 'portugueseTitle', 'caption', 'alt', 'credit', 'productionDate',
  'depictedDate', 'representation', 'sourceUrl', 'originalFileUrl', 'license',
  'licenseUrl', 'holdingInstitution', 'relationship', 'verifiedOn', 'validationStatus',
];

const inventory = cards.map((card, index) => ({
  id: card.id,
  title: card.title,
  sourceLine: card.sourceLine ?? null,
  parent: card.parent,
  chapter: Math.floor(index / 8) + 1,
  text: Object.hasOwn(explanations, card.id) ? 'rewrite-present' : 'pending',
  illustrations: (illustrations[card.id] ?? []).map(image => ({
    path: image.path,
    missingMetadata: metadataFields.filter(field => !image[field]),
    declaredStatus: image.validationStatus ?? null,
  })),
  legacyMediaCount: (legacyMedia[card.id] ?? legacyMedia[card.parent]?.filter(
    image => image.milestone === card.title.split(' - ')[1],
  ) ?? []).length,
  orphan: card.parent != null && !sectionsById.has(card.parent),
}));

console.log(JSON.stringify({
  totals: {
    sections: sections.length,
    cards: cards.length,
    chapters: Math.ceil(cards.length / 8),
    cardsWithRewrites: inventory.filter(card => card.text === 'rewrite-present').length,
    cardsWithCuratedImages: inventory.filter(card => card.illustrations.length).length,
  },
  cards: inventory,
  nonCardSections: sections.filter(section => !cardIds.has(section.id)).map(section => ({
    id: section.id,
    title: section.title,
    parent: section.parent,
    sourceLine: section.sourceLine,
    status: 'review-not-recorded',
  })),
}, null, 2));
