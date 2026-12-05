export type HouseGeom = {
  house: number;
  signX: number;
  signY: number;
  px: number;
  py: number;
  dx: number;
  dy: number;
  cols: number;
  split: boolean;
};

export const HOUSE_GEOM: HouseGeom[] = [
  { house: 1, signX: 180, signY: 36, px: 180, py: 58, dx: 0, dy: 13, cols: 1, split: false },
  { house: 2, signX: 266, signY: 58, px: 214, py: 22, dx: 22, dy: 16, cols: 5, split: false },
  { house: 3, signX: 334, signY: 50, px: 326, py: 70, dx: -16, dy: 12, cols: 1, split: true },
  { house: 4, signX: 278, signY: 126, px: 266, py: 152, dx: 0, dy: 13, cols: 1, split: false },
  { house: 5, signX: 334, signY: 220, px: 318, py: 242, dx: -16, dy: 15, cols: 1, split: true },
  { house: 6, signX: 266, signY: 302, px: 214, py: 324, dx: 22, dy: 16, cols: 5, split: false },
  { house: 7, signX: 180, signY: 332, px: 180, py: 190, dx: 0, dy: 13, cols: 1, split: false },
  { house: 8, signX: 94, signY: 302, px: 58, py: 324, dx: 22, dy: 16, cols: 5, split: false },
  { house: 9, signX: 26, signY: 220, px: 42, py: 242, dx: 16, dy: 15, cols: 1, split: true },
  { house: 10, signX: 82, signY: 126, px: 94, py: 152, dx: 0, dy: 13, cols: 1, split: false },
  { house: 11, signX: 26, signY: 50, px: 42, py: 70, dx: 16, dy: 12, cols: 1, split: true },
  { house: 12, signX: 94, signY: 58, px: 58, py: 22, dx: 22, dy: 16, cols: 5, split: false }
];

export function planetAnchor(geom: HouseGeom, index: number, count: number): { x: number; y: number } {
  const cols = geom.cols > 1 ? geom.cols : geom.split && count > 6 ? 2 : 1;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return {
    x: geom.px + (cols === 1 ? 0 : col * geom.dx),
    y: geom.py + row * geom.dy
  };
}
