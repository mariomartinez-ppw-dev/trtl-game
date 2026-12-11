// @ts-check
/** @typedef {import('../types.js').Point} Point */

/** @param {Point} a @param {Point} b @returns {Point} */
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });

/** @param {Point} a @param {Point} b */
export const dot = (a, b) => a.x * b.x + a.y * b.y;

/** 2D cross product (z component). @param {Point} a @param {Point} b */
export const cross = (a, b) => a.x * b.y - a.y * b.x;

/** @param {Point} a @param {Point} b */
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Projects p onto the line through a→b.
 * @param {Point} p @param {Point} a @param {Point} b
 * @returns {{ t: number, point: Point, distance: number }}
 *   t is the position along a→b (0 at a, 1 at b); distance is from p to the projection.
 */
export function projectOnSegment(p, a, b) {
  const ab = sub(b, a);
  const lenSq = dot(ab, ab);
  const t = lenSq === 0 ? 0 : dot(sub(p, a), ab) / lenSq;
  const point = { x: a.x + t * ab.x, y: a.y + t * ab.y };
  return { t, point, distance: distance(p, point) };
}
