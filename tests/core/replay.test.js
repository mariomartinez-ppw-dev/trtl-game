import { describe, it, expect } from 'vitest';
import { replay } from '../../src/core/replay.js';
import { INITIAL_POSE } from '../../src/core/turtle.js';

const fd = (distance) => ({ type: 'forward', distance });
const bk = (distance) => ({ type: 'back', distance });
const rt = (angle) => ({ type: 'right', angle });
const lt = (angle) => ({ type: 'left', angle });
const pu = { type: 'penUp' };
const pd = { type: 'penDown' };

/** Repeats a list of commands n times (test helper, not a game feature). */
const repeat = (n, cmds) => Array.from({ length: n }, () => cmds).flat();

describe('replay', () => {
  it('returns the initial pose and no segments for an empty list', () => {
    expect(replay([])).toEqual({ pose: { ...INITIAL_POSE }, segments: [] });
  });

  it('draws a square turning right that closes exactly', () => {
    const { pose, segments } = replay(repeat(4, [fd(4), rt(90)]));
    expect(pose).toEqual({ x: 0, y: 0, heading: 0, penDown: true });
    expect(segments.map((s) => s.to)).toEqual([
      { x: 0, y: 4 },
      { x: 4, y: 4 },
      { x: 4, y: 0 },
      { x: 0, y: 0 },
    ]);
  });

  it('draws a square turning left that closes exactly', () => {
    const { pose, segments } = replay(repeat(4, [fd(4), lt(90)]));
    expect(pose).toEqual({ x: 0, y: 0, heading: 0, penDown: true });
    expect(segments[1].to).toEqual({ x: -4, y: 4 });
  });

  it('draws an equilateral triangle that closes within tolerance', () => {
    const { pose, segments } = replay(repeat(3, [fd(5), rt(120)]));
    expect(segments).toHaveLength(3);
    expect(pose.x).toBeCloseTo(0, 9);
    expect(pose.y).toBeCloseTo(0, 9);
    expect(pose.heading).toBe(0);
  });

  it('draws a house roof: 45° climb and descent lands on the other corner', () => {
    // From the top-left corner of a 4×4 square, heading right.
    const side = 2 * Math.SQRT2; // roof side of a right-angled roof
    const { pose } = replay([fd(4), rt(45), fd(side), rt(90), fd(side)]);
    expect(pose.x).toBeCloseTo(4, 9);
    expect(pose.y).toBeCloseTo(4, 9);
  });

  it('links each segment to the command that drew it', () => {
    const { segments } = replay([fd(1), rt(90), fd(2), pu, fd(3), pd, bk(1)]);
    expect(segments.map((s) => s.commandIndex)).toEqual([0, 2, 6]);
  });

  it('does not draw while the pen is up, but still moves', () => {
    const { pose, segments } = replay([pu, fd(3), pd, fd(1)]);
    expect(pose.y).toBe(4);
    expect(segments).toEqual([{ from: { x: 0, y: 3 }, to: { x: 0, y: 4 }, commandIndex: 3 }]);
  });

  it('is deterministic', () => {
    const commands = [fd(3.3), rt(37), fd(2.1), lt(113), bk(1.7), rt(360)];
    expect(replay(commands)).toEqual(replay(commands));
  });

  it('does not mutate the command list', () => {
    const commands = Object.freeze([fd(1), rt(90)]);
    expect(() => replay(commands)).not.toThrow();
  });
});
