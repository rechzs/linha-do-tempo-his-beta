import type { WorldLandscape } from './world-stages.js';

const riverCourse = [[310, 0], [393, 142], [487, 185], [587, 351], [735, 540]] as const;
export const landscape: WorldLandscape = {
  width: 960, height: 540, background: 0x445037,
  plains: { color: 0x8d744a, border: [[560, 0], [960, 0], [960, 540], [120, 540], [420, 321]] },
  hills: [
    { x: 96, y: 88, size: 61 }, { x: 181, y: 68, size: 68 },
    { x: 258, y: 86, size: 50 }, { x: 810, y: 91, size: 77 },
    { x: 883, y: 115, size: 60 }, { x: 920, y: 74, size: 46 },
  ],
  groves: [[94, 171], [201, 118], [112, 301], [367, 284], [441, 399], [808, 278]],
  rivers: [
    { name: 'Eufrates', course: riverCourse, labelAt: [490, 253] },
    { name: 'Tigre', course: riverCourse.map(([x, y]) => [x + 122, y]), labelAt: [669, 246] },
  ],
};
