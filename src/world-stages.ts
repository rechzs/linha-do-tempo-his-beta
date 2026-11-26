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
  return stages.find(stage => stage.id === id);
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
  readonly entryEventId: string;
  readonly points: readonly WorldStage[];
  readonly landscape: WorldLandscape;
}

export const region: WorldRegion = {
  id: 'crescente-fertil',
  fragment: 'regiao/crescente-fertil',
  entryEventId: stages[0]?.id ?? '',
  points: stages,
  landscape,
};

export function eventForWorldFragment(fragment: string) {
  return !fragment || fragment === region.fragment ? region.entryEventId : fragment;
}
