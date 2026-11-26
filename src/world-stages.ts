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
  readonly rivers: readonly (readonly Point[])[];
}

const riverCourse = [[310, 0], [393, 142], [487, 185], [587, 351], [735, 540]] as const;
const landscape: WorldLandscape = {
  width: 960, height: 540, background: 0x445037,
  plains: { color: 0x8d744a, border: [[560, 0], [960, 0], [960, 540], [120, 540], [420, 321]] },
  hills: [
    { x: 96, y: 88, size: 61 }, { x: 181, y: 68, size: 68 },
    { x: 258, y: 86, size: 50 }, { x: 810, y: 91, size: 77 },
    { x: 883, y: 115, size: 60 }, { x: 920, y: 74, size: 46 },
  ],
  groves: [[94, 171], [201, 118], [112, 301], [367, 284], [441, 399], [808, 278]],
  rivers: [riverCourse, riverCourse.map(([x, y]) => [x + 122, y])],
};

export interface WorldRegion {
  readonly id: string;
  readonly fragment: string;
  readonly label: string;
  readonly title: string;
  readonly entryEventId: string;
  readonly points: readonly WorldStage[];
  readonly landscape: WorldLandscape;
}

export const region: WorldRegion = {
  id: 'crescente-fertil',
  label: 'Crescente Fértil',
  title: 'Tigre e Eufrates',
  fragment: 'regiao/crescente-fertil',
  entryEventId: stages[0]?.id ?? '',
  points: stages,
  landscape,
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
  landscape: {
    width: 960, height: 540, background: 0xa68658,
    plains: { color: 0x687b50, border: [[422, 0], [555, 0], [513, 161], [474, 253],
      [553, 540], [460, 540], [384, 262], [415, 163]] },
    hills: [{ x: 222, y: 169, size: 68 }, { x: 737, y: 373, size: 78 }],
    groves: [[452, 103], [452, 228], [505, 437]],
    rivers: [[[483, 540], [448, 394], [428, 255], [469, 145], [494, 0]]],
  },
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
