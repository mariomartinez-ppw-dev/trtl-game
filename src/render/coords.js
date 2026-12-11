// @ts-check
/** @typedef {import('../core/types.js').Point} Point */

/**
 * The only place where model coordinates (y up) become SVG coordinates (y down).
 * @param {Point} p
 * @returns {Point}
 */
export function toSvg(p) {
  return { x: p.x, y: -p.y + 0 }; // `+ 0` avoids -0
}
