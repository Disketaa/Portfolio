import { ProfileServices } from '../Content/Portfolio.ts';

const columns = 8;
// Six rows keep alternating color and service pools, and the three-row offset
// pattern aligned across the loop. Two periods still cover the rotated viewport.
const rowCount = 6;
const pools = [
  ProfileServices.filter((_, index) => index % 2 === 0),
  ProfileServices.filter((_, index) => index % 2 === 1),
] as const;
const cards = Array.from({ length: columns * rowCount }, (_, index) => {
  const row = Math.floor(index / columns);
  const column = index % columns;
  const pool = pools[row % 2 === 0 ? 0 : 1];
  const service = pool[(Math.floor(row / 2) * columns + column) % pool.length];
  if (!service) throw new Error('Empty gallery service pool');
  return { service, row, column };
});
export const ProfileGalleryLayout = { cards, rowCount, columns };
