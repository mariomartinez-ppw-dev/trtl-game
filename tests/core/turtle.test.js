import { describe, it, expect } from 'vitest';
import {
  INITIAL_POSE,
  applyCommand,
  headingToVector,
  normalizeHeading,
  validateCommand,
} from '../../src/core/turtle.js';

const fd = (distance) => ({ type: 'forward', distance });
const bk = (distance) => ({ type: 'back', distance });
const rt = (angle) => ({ type: 'right', angle });
const lt = (angle) => ({ type: 'left', angle });

describe('initial pose', () => {
  it('starts at the origin, facing up, pen down', () => {
    expect(INITIAL_POSE).toEqual({ x: 0, y: 0, heading: 0, penDown: true });
  });
});

describe('normalizeHeading', () => {
  it.each([
    [0, 0],
    [90, 90],
    [360, 0],
    [450, 90],
    [-90, 270],
    [-360, 0],
    [720 + 45, 45],
  ])('%d° → %d°', (input, expected) => {
    expect(normalizeHeading(input)).toBe(expected);
  });

  it('never returns -0', () => {
    expect(Object.is(normalizeHeading(-0), 0)).toBe(true);
    expect(Object.is(normalizeHeading(-360), 0)).toBe(true);
  });

  it('removes float noise near whole angles', () => {
    expect(normalizeHeading(0.1 + 0.2 + 89.7)).toBe(90);
  });
});

describe('headingToVector', () => {
  it('is exact for multiples of 90° (0° = up, clockwise)', () => {
    expect(headingToVector(0)).toEqual({ dx: 0, dy: 1 });
    expect(headingToVector(90)).toEqual({ dx: 1, dy: 0 });
    expect(headingToVector(180)).toEqual({ dx: 0, dy: -1 });
    expect(headingToVector(270)).toEqual({ dx: -1, dy: 0 });
  });

  it('points up-right at 45°', () => {
    const { dx, dy } = headingToVector(45);
    expect(dx).toBeCloseTo(Math.SQRT1_2, 12);
    expect(dy).toBeCloseTo(Math.SQRT1_2, 12);
  });
});

describe('applyCommand: moves', () => {
  it('forward moves along the heading and draws a segment', () => {
    const { pose, segment } = applyCommand(INITIAL_POSE, fd(5));
    expect(pose).toEqual({ x: 0, y: 5, heading: 0, penDown: true });
    expect(segment).toEqual({ from: { x: 0, y: 0 }, to: { x: 0, y: 5 } });
  });

  it('back moves opposite to the heading without changing it, and draws', () => {
    const start = { x: 0, y: 0, heading: 90, penDown: true };
    const { pose, segment } = applyCommand(start, bk(3));
    expect(pose).toEqual({ x: -3, y: 0, heading: 90, penDown: true });
    expect(segment).toEqual({ from: { x: 0, y: 0 }, to: { x: -3, y: 0 } });
  });

  it('moves without drawing when the pen is up', () => {
    const start = { ...INITIAL_POSE, penDown: false };
    const { pose, segment } = applyCommand(start, fd(2));
    expect(pose.y).toBe(2);
    expect(segment).toBeNull();
  });

  it('does not mutate the input pose', () => {
    const start = { ...INITIAL_POSE };
    applyCommand(start, fd(1));
    expect(start).toEqual(INITIAL_POSE);
  });
});

describe('applyCommand: turns and pen', () => {
  it('right turns clockwise, left counter-clockwise, without moving', () => {
    expect(applyCommand(INITIAL_POSE, rt(90))).toEqual({
      pose: { x: 0, y: 0, heading: 90, penDown: true },
      segment: null,
    });
    expect(applyCommand(INITIAL_POSE, lt(90)).pose.heading).toBe(270);
  });

  it('a full 360° turn returns to the same heading', () => {
    expect(applyCommand({ ...INITIAL_POSE, heading: 30 }, rt(360)).pose.heading).toBe(30);
  });

  it('penUp / penDown toggle the pen, and repeating is allowed', () => {
    const up = applyCommand(INITIAL_POSE, { type: 'penUp' }).pose;
    expect(up.penDown).toBe(false);
    expect(applyCommand(up, { type: 'penUp' }).pose.penDown).toBe(false);
    expect(applyCommand(up, { type: 'penDown' }).pose.penDown).toBe(true);
  });
});

describe('validateCommand', () => {
  it.each([
    [null],
    ['forward'],
    [{ type: 'jump' }],
    [{ type: 'forward' }],
    [{ type: 'forward', distance: 0 }],
    [{ type: 'forward', distance: -1 }],
    [{ type: 'back', distance: Number.NaN }],
    [{ type: 'back', distance: Infinity }],
    [{ type: 'forward', distance: '5' }],
    [{ type: 'right', angle: 0 }],
    [{ type: 'left', angle: -90 }],
    [{ type: 'right', angle: 361 }],
  ])('rejects %j', (command) => {
    expect(() => validateCommand(command)).toThrow();
  });

  it.each([
    [fd(0.5)],
    [bk(10)],
    [rt(360)],
    [lt(0.1)],
    [{ type: 'penUp' }],
    [{ type: 'penDown' }],
  ])('accepts %j', (command) => {
    expect(() => validateCommand(command)).not.toThrow();
  });

  it('applyCommand rejects invalid commands too', () => {
    expect(() => applyCommand(INITIAL_POSE, fd(0))).toThrow();
  });
});
