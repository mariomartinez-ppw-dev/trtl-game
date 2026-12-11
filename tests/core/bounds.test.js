import { describe, it, expect } from 'vitest';
import { computeBounds } from '../../src/core/bounds.js';
import { replay } from '../../src/core/replay.js';

describe('computeBounds', () => {
  it('is just the turtle position when nothing is drawn', () => {
    const pose = { x: 2, y: -3, heading: 0, penDown: true };
    expect(computeBounds([], pose)).toEqual({ minX: 2, minY: -3, maxX: 2, maxY: -3 });
  });

  it('covers all segments', () => {
    const { pose, segments } = replay([
      { type: 'forward', distance: 4 },
      { type: 'right', angle: 90 },
      { type: 'forward', distance: 3 },
      { type: 'right', angle: 90 },
      { type: 'forward', distance: 6 },
    ]);
    expect(computeBounds(segments, pose)).toEqual({ minX: 0, minY: -2, maxX: 3, maxY: 4 });
  });

  it('includes the turtle when it moved away with the pen up', () => {
    const { pose, segments } = replay([
      { type: 'forward', distance: 1 },
      { type: 'penUp' },
      { type: 'back', distance: 5 },
    ]);
    expect(computeBounds(segments, pose)).toEqual({ minX: 0, minY: -4, maxX: 0, maxY: 1 });
  });
});
