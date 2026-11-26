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

export const region = {
  id: 'crescente-fertil',
  fragment: 'regiao/crescente-fertil',
  entryEventId: stages[0]?.id ?? '',
  points: stages,
} as const;

export function eventForWorldFragment(fragment: string) {
  return !fragment || fragment === region.fragment ? region.entryEventId : fragment;
}
