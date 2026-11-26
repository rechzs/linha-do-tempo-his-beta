type Point = readonly [x: number, y: number];
type StageLayer = {
  readonly kind: 'cultivation' | 'buildings';
  readonly color: number;
  readonly rectangles: readonly (readonly [x: number, y: number, width: number, height: number])[];
} | {
  readonly kind: 'canals';
  readonly color: number;
  readonly paths: readonly (readonly Point[])[];
};

interface WorldStage {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly description: string;
  readonly layers: readonly StageLayer[];
}

export const stages: readonly WorldStage[] = [
  {
    id: '1-c-10-000-4-000-a-c-revolucao-neolitica',
    label: 'Crescente Fértil', x: 258, y: 174,
    description: 'Campos cultivados e moradias representam agricultura e sedentarização.',
    layers: [
      {
        kind: 'cultivation', color: 0xb49a56,
        rectangles: Array.from({ length: 5 }, (_, row) => [172, 202 + 7 * row, 60, 4]),
      },
      {
        kind: 'buildings', color: 0xc68b5a,
        rectangles: Array.from({ length: 3 }, (_, house) => [250 + 16 * house, 209, 10, 13]),
      },
    ],
  },
  {
    id: '2-c-3-500-a-c-em-diante-mesopotamia',
    label: 'Ur e Uruk', x: 680, y: 370,
    description: 'Canais e construções representam a irrigação e as cidades-Estado.',
    layers: [
      {
        kind: 'canals', color: 0x789d8d,
        paths: [[[587, 351], [636, 398], [764, 398]], [[642, 398], [642, 335]]],
      },
      {
        kind: 'buildings', color: 0xc68b5a,
        rectangles: Array.from({ length: 5 }, (_, block) => [656 + 17 * block, 409, 12, 15]),
      },
    ],
  },
];

export function resolveWorldStage(id: string) {
  return regionForWorldFragment(id).points.find(stage => stage.id === id);
}

export interface WorldLandscape {
  readonly width: number;
  readonly height: number;
  readonly background: number;
  readonly plains: { readonly color: number; readonly border: readonly Point[] };
  readonly hills: readonly { readonly x: number; readonly y: number; readonly size: number }[];
  readonly groves: readonly Point[];
  readonly rivers: readonly {
    readonly name: string;
    readonly course: readonly Point[];
    readonly labelAt: Point;
  }[];
}

export interface WorldRegion {
  readonly id: string;
  readonly fragment: string;
  readonly label: string;
  readonly title: string;
  readonly entryEventId: string;
  readonly points: readonly WorldStage[];
  readonly loadLandscape: () => Promise<{ landscape: WorldLandscape }>;
}

export const region: WorldRegion = {
  id: 'crescente-fertil',
  label: 'Crescente Fértil',
  title: 'Tigre e Eufrates',
  fragment: 'regiao/crescente-fertil',
  entryEventId: stages[0]?.id ?? '',
  points: stages,
  loadLandscape: () => import('./fertile-crescent-landscape.js'),
};

const egyptStage: WorldStage = {
  id: '2-c-3-100-a-c-30-a-c-egito-antigo',
  label: 'Vale do Nilo', x: 462, y: 297,
  description: 'As faixas de cultivo junto ao rio ilustram a importância das cheias do Nilo para a agricultura egípcia.',
  layers: [
    { kind: 'cultivation', color: 0xadb979, rectangles: [
      [391, 265, 26, 12], [386, 282, 27, 12], [381, 299, 28, 12],
      [491, 270, 25, 13], [495, 289, 25, 12], [499, 308, 25, 12],
    ] },
  ],
};

export const regions: readonly WorldRegion[] = [region, {
  id: 'vale-do-nilo',
  fragment: 'regiao/vale-do-nilo',
  label: 'Vale do Nilo',
  title: 'Rio Nilo',
  entryEventId: egyptStage.id,
  points: [egyptStage],
  loadLandscape: () => import('./nile-landscape.js'),
}];

export function regionForWorldFragment(fragment: string, fallbackRegionId?: string) {
  return regions.find(candidate => candidate.fragment === fragment
    || candidate.points.some(point => point.id === fragment))
    ?? regions.find(candidate => candidate.id === fallbackRegionId)
    ?? region;
}

export function regionContextForHistory(fragment: string, activeRegion: WorldRegion) {
  const regionIsExplicit = !fragment || fragment === activeRegion.fragment
    || activeRegion.points.some(point => point.id === fragment);
  return regionIsExplicit ? undefined : activeRegion.id;
}

export function eventForWorldFragment(fragment: string, activeRegion = regionForWorldFragment(fragment)) {
  return !fragment || fragment === activeRegion.fragment ? activeRegion.entryEventId : fragment;
}
