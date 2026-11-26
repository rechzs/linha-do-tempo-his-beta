import type { WorldLandscape } from './world-stages.js';

export const landscape: WorldLandscape = {
    width: 960, height: 540, background: 0xa68658,
    plains: { color: 0x687b50, border: [[422, 0], [555, 0], [513, 161], [474, 253],
      [553, 540], [460, 540], [384, 262], [415, 163]] },
    hills: [{ x: 222, y: 169, size: 68 }, { x: 737, y: 373, size: 78 }],
    groves: [[452, 103], [452, 228], [505, 437]],
    rivers: [{
      name: 'Nilo', labelAt: [493, 206],
      course: [[483, 540], [448, 394], [428, 255], [469, 145], [494, 0]],
    }],
  };
