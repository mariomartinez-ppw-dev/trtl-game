// @ts-check
/** @typedef {import('./types.js').Segment} Segment */
/** @typedef {import('./types.js').Pose} Pose */

/**
 * Axis-aligned bounding box in model coordinates (y up).
 * @typedef {object} Bounds
 * @property {number} minX
 * @property {number} minY
 * @property {number} maxX
 * @property {number} maxY
 */

/**
 * Bounding box of everything visible: the drawn segments plus the turtle
 * (which can be away from the drawing after a pen-up move).
 * @param {readonly Segment[]} segments
 * @param {Pose} pose
 * @returns {Bounds}
 */
export function computeBounds(segments, pose) {
  let minX = pose.x;
  let maxX = pose.x;
  let minY = pose.y;
  let maxY = pose.y;
  for (const { from, to } of segments) {
    minX = Math.min(minX, from.x, to.x);
    maxX = Math.max(maxX, from.x, to.x);
    minY = Math.min(minY, from.y, to.y);
    maxY = Math.max(maxY, from.y, to.y);
  }
  return { minX, minY, maxX, maxY };
}
