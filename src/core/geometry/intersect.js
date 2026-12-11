// @ts-check
import { cross, sub } from './vec.js';

/** @typedef {import('../types.js').Point} Point */

/**
 * Crossing point of segments p1→p2 and q1→q2, or null when they do not cross
 * or are parallel. Collinear overlaps are NOT reported here: the graph builder
 * handles them by splitting segments at vertices that lie on them.
 * @param {Point} p1 @param {Point} p2 @param {Point} q1 @param {Point} q2
 * @param {number} [epsilon]
 * @returns {Point | null}
 */
export function segmentIntersection(p1, p2, q1, q2, epsilon = 1e-9) {
  const r = sub(p2, p1);
  const s = sub(q2, q1);
  const denom = cross(r, s);
  const scale = Math.hypot(r.x, r.y) * Math.hypot(s.x, s.y);
  if (scale === 0 || Math.abs(denom) <= epsilon * scale) return null; // parallel

  const qp = sub(q1, p1);
  const t = cross(qp, s) / denom;
  const u = cross(qp, r) / denom;
  if (t < -epsilon || t > 1 + epsilon || u < -epsilon || u > 1 + epsilon) return null;

  return { x: p1.x + t * r.x, y: p1.y + t * r.y };
}
