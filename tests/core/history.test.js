import { describe, it, expect } from 'vitest';
import {
  activeCommands,
  canRedo,
  canUndo,
  createHistory,
  push,
  redo,
  undo,
} from '../../src/core/history.js';
import { replay } from '../../src/core/replay.js';

const fd = (distance) => ({ type: 'forward', distance });
const rt = (angle) => ({ type: 'right', angle });

/** Pushes several commands in order. */
const pushAll = (h, cmds) => cmds.reduce(push, h);

describe('history', () => {
  it('starts empty with nothing to undo or redo', () => {
    const h = createHistory();
    expect(activeCommands(h)).toEqual([]);
    expect(canUndo(h)).toBe(false);
    expect(canRedo(h)).toBe(false);
  });

  it('push adds active commands', () => {
    const h = pushAll(createHistory(), [fd(1), rt(90)]);
    expect(activeCommands(h)).toEqual([fd(1), rt(90)]);
    expect(canUndo(h)).toBe(true);
    expect(canRedo(h)).toBe(false);
  });

  it('undo and redo move through the commands', () => {
    const h = pushAll(createHistory(), [fd(1), rt(90), fd(2)]);
    const u1 = undo(h);
    const u2 = undo(u1);
    expect(activeCommands(u2)).toEqual([fd(1)]);
    expect(canRedo(u2)).toBe(true);
    expect(activeCommands(redo(u2))).toEqual([fd(1), rt(90)]);
    expect(activeCommands(redo(redo(u2)))).toEqual(activeCommands(h));
  });

  it('undo with nothing to undo and redo with nothing to redo are no-ops', () => {
    const empty = createHistory();
    expect(undo(empty)).toBe(empty);
    const h = push(empty, fd(1));
    expect(redo(h)).toBe(h);
  });

  it('pushing after undo discards the redo tail', () => {
    const h = pushAll(createHistory(), [fd(1), rt(90), fd(2)]);
    const branched = push(undo(undo(h)), fd(5));
    expect(activeCommands(branched)).toEqual([fd(1), fd(5)]);
    expect(canRedo(branched)).toBe(false);
  });

  it('never mutates the previous history', () => {
    const h1 = push(createHistory(), fd(1));
    const snapshot = structuredClone(h1);
    push(h1, rt(90));
    undo(h1);
    expect(h1).toEqual(snapshot);
  });

  it('rejects invalid commands so they never enter the history', () => {
    expect(() => push(createHistory(), fd(-1))).toThrow();
  });

  it('replaying the active commands after undo gives the earlier drawing', () => {
    const h = pushAll(createHistory(), [fd(4), rt(90), fd(4)]);
    const { pose, segments } = replay(activeCommands(undo(h)));
    expect(segments).toHaveLength(1);
    expect(pose).toEqual({ x: 0, y: 4, heading: 90, penDown: true });
  });
});
