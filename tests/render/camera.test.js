import { describe, it, expect } from 'vitest';
import { computeView, DEFAULT_VIEW_WIDTH, VIEW_MARGIN } from '../../src/render/camera.js';
import { toSvg } from '../../src/render/coords.js';

const PORTRAIT = 0.5; // e.g. 400×800 px drawing area
const point = (x, y) => ({ minX: x, minY: y, maxX: x, maxY: y });

/** Model-space rectangle (y up) covered by a viewBox. */
const covered = (v) => ({ minX: v.x, maxX: v.x + v.width, minY: -(v.y + v.height), maxY: -v.y });

describe('computeView', () => {
  it('shows the default view, centred on the origin, when content is small', () => {
    const v = computeView(point(0, 0), PORTRAIT);
    expect(v.width).toBe(DEFAULT_VIEW_WIDTH);
    expect(v.height).toBe(DEFAULT_VIEW_WIDTH / PORTRAIT);
    expect(v.x).toBe(-DEFAULT_VIEW_WIDTH / 2);
    expect(v.y).toBe(-DEFAULT_VIEW_WIDTH / PORTRAIT / 2);
  });

  it('does not move while content stays inside the default view', () => {
    const square = { minX: 0, minY: 0, maxX: 3, maxY: 3 };
    expect(computeView(square, PORTRAIT)).toEqual(computeView(point(0, 0), PORTRAIT));
  });

  it('always matches the screen aspect ratio', () => {
    for (const aspect of [0.4, 0.75, 1, 1.6]) {
      const v = computeView({ minX: -20, minY: -1, maxX: 3, maxY: 30 }, aspect);
      expect(v.width / v.height).toBeCloseTo(aspect, 9);
    }
  });

  it('grows to keep content plus margin visible', () => {
    const content = { minX: -1, minY: 0, maxX: 12, maxY: 4 };
    const c = covered(computeView(content, PORTRAIT));
    expect(c.maxX).toBeGreaterThanOrEqual(12 + VIEW_MARGIN - 1e-9);
    expect(c.minX).toBeLessThanOrEqual(-1 - VIEW_MARGIN + 1e-9);
    expect(c.minY).toBeLessThanOrEqual(0);
    expect(c.maxY).toBeGreaterThanOrEqual(4);
  });

  it('keeps the origin area visible when content is far away', () => {
    const c = covered(computeView(point(0, 40), PORTRAIT));
    expect(c.minX).toBeLessThanOrEqual(-DEFAULT_VIEW_WIDTH / 2);
    expect(c.maxY).toBeGreaterThanOrEqual(40 + VIEW_MARGIN - 1e-9);
    expect(c.minY).toBeLessThanOrEqual(-DEFAULT_VIEW_WIDTH / PORTRAIT / 2);
  });

  it('never shrinks below the default view', () => {
    const v = computeView(point(0, 0), 2);
    expect(v.width).toBeGreaterThanOrEqual(DEFAULT_VIEW_WIDTH);
  });
});

describe('toSvg', () => {
  it('flips the y axis and keeps x', () => {
    expect(toSvg({ x: 3, y: 4 })).toEqual({ x: 3, y: -4 });
    expect(toSvg({ x: -1, y: -2 })).toEqual({ x: -1, y: 2 });
  });

  it('never produces -0', () => {
    expect(Object.is(toSvg({ x: 0, y: 0 }).y, 0)).toBe(true);
  });
});
