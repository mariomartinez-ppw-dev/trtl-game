// @ts-check
// Shared JSDoc types for the core model. No runtime code.
//
// Conventions (see CLAUDE.md):
// - Coordinates are mathematical: x to the right, y UP. Only the renderer flips y.
// - Heading is in degrees within [0, 360): 0 = up, 90 = right (clockwise positive).
// - Distances are abstract grid units, not pixels.

/**
 * @typedef {object} Point
 * @property {number} x
 * @property {number} y
 */

/**
 * @typedef {object} Pose
 * @property {number} x
 * @property {number} y
 * @property {number} heading  Degrees in [0, 360). 0 = up, clockwise positive.
 * @property {boolean} penDown
 */

/**
 * @typedef {{ type: 'forward' | 'back', distance: number }} MoveCommand
 * @typedef {{ type: 'left' | 'right', angle: number }} TurnCommand
 * @typedef {{ type: 'penUp' | 'penDown' }} PenCommand
 * @typedef {MoveCommand | TurnCommand | PenCommand} Command
 */

/**
 * A drawn line, produced by a move command with the pen down.
 * @typedef {object} Segment
 * @property {Point} from
 * @property {Point} to
 * @property {number} commandIndex  Index of the source command in the replayed list.
 */

/**
 * Undo/redo history. `commands.slice(0, cursor)` are the active commands;
 * the rest is the redo tail.
 * @typedef {object} History
 * @property {readonly Command[]} commands
 * @property {number} cursor
 */

export {};
