// @ts-check
import { INITIAL_POSE, applyCommand } from './turtle.js';

/** @typedef {import('./types.js').Command} Command */
/** @typedef {import('./types.js').Pose} Pose */
/** @typedef {import('./types.js').Segment} Segment */

/**
 * Rebuilds the turtle state from scratch. The command list is the single
 * source of truth; pose and drawing are always derived from it.
 * Deterministic: the same commands always produce the same result.
 * @param {readonly Command[]} commands
 * @returns {{ pose: Pose, segments: Segment[] }}
 */
export function replay(commands) {
  /** @type {Pose} */
  let pose = { ...INITIAL_POSE };
  /** @type {Segment[]} */
  const segments = [];

  commands.forEach((command, commandIndex) => {
    const result = applyCommand(pose, command);
    pose = result.pose;
    if (result.segment) segments.push({ ...result.segment, commandIndex });
  });

  return { pose, segments };
}
