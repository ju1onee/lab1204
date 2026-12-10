import type { CSSProperties } from 'react';

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export type Rect = readonly [left: number, top: number, width: number, height: number];

export function box([left, top, width, height]: Rect): CSSProperties {
  return { left, top, width, height };
}

export const layout = {
  pastDoor: [875, 45, 193, 341],
  closet: [269, 114, 708, 520],
  snowIcon: [512, 500, 42, 41],
  facebookIcon: [661, 500, 40, 38],
  remote: [814, 490, 143, 75],
  television: [521, 72, 417, 226],
  diary: [476, 466, 321, 229],
  cameraScreen: [489, 131, 297, 509],
  facebookIllustration: [501, 126, 301, 525],
  facebookScreen: [497, 133, 294, 508],
  facebookComposer: [12, 94, 268, 42],
  facebookPortraitComposer: [509, 228, 268, 42],
  facebookPortraitPost: [498, 228, 291, 412],
  phoneMessage: [503, 153, 271, 100],
  diaryLeft: [331, 181, 267, 346],
  diaryRight: [668, 158, 311, 382],
} as const satisfies Record<string, Rect>;
