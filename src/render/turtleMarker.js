// @ts-check
const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Builds a very simple top-down turtle, drawn facing up (heading 0°),
 * centred on (0, 0) and roughly 8 units tall.
 * @returns {SVGGElement}
 */
export function createTurtleMarker() {
  const g = document.createElementNS(SVG_NS, 'g');
  g.classList.add('turtle');

  /** @type {[string, string, Record<string, number | string>][]} */
  const parts = [
    // legs
    ['ellipse', 'skin', { cx: -2.4, cy: -1.8, rx: 1, ry: 0.8 }],
    ['ellipse', 'skin', { cx: 2.4, cy: -1.8, rx: 1, ry: 0.8 }],
    ['ellipse', 'skin', { cx: -2.4, cy: 2, rx: 1, ry: 0.8 }],
    ['ellipse', 'skin', { cx: 2.4, cy: 2, rx: 1, ry: 0.8 }],
    // head (SVG y grows downward, so "up" is negative y)
    ['circle', 'skin', { cx: 0, cy: -3.6, r: 1.1 }],
    // tail
    ['polygon', 'skin', { points: '-0.5,3.2 0.5,3.2 0,4.4' }],
    // shell
    ['ellipse', 'shell', { cx: 0, cy: 0.2, rx: 2.5, ry: 3 }],
  ];

  for (const [tag, cls, attrs] of parts) {
    const el = document.createElementNS(SVG_NS, tag);
    el.classList.add(cls);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    g.appendChild(el);
  }

  return g;
}
