// @ts-check
/** @typedef {import('../core/bounds.js').Bounds} Bounds */

/**
 * An SVG viewBox (y down), in grid units.
 * @typedef {object} ViewBox
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 */

/** Width of the default view, in grid units. */
export const DEFAULT_VIEW_WIDTH = 10;

/** Free space kept around the content when the view has to grow. */
export const VIEW_MARGIN = 1.5;

/**
 * "Grow only when needed" camera. Pure: no DOM.
 *
 * The view is the default rectangle (DEFAULT_VIEW_WIDTH wide, centred on the
 * origin) unless the content plus a margin no longer fits; then it grows just
 * enough to contain both. It never shrinks below the default, and it always
 * matches the screen's aspect ratio so the grid fills the whole drawing area.
 *
 * @param {Bounds} bounds   Content bounds in model coordinates (y up).
 * @param {number} aspect   Drawing area width / height, in pixels.
 * @returns {ViewBox}
 */
export function computeView(bounds, aspect) {
  const defaultW = DEFAULT_VIEW_WIDTH;
  const defaultH = DEFAULT_VIEW_WIDTH / aspect;

  // Required rectangle in model coordinates: default view ∪ padded content.
  const minX = Math.min(-defaultW / 2, bounds.minX - VIEW_MARGIN);
  const maxX = Math.max(defaultW / 2, bounds.maxX + VIEW_MARGIN);
  const minY = Math.min(-defaultH / 2, bounds.minY - VIEW_MARGIN);
  const maxY = Math.max(defaultH / 2, bounds.maxY + VIEW_MARGIN);

  // Expand the shorter side so the rectangle matches the screen's aspect.
  let width = maxX - minX;
  let height = maxY - minY;
  if (width / height < aspect) width = height * aspect;
  else height = width / aspect;

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  // Convert to SVG (y down): the top edge is at -maxY.
  return { x: cx - width / 2, y: -(cy + height / 2), width, height };
}
