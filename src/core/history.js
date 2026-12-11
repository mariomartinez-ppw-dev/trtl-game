// @ts-check
import { validateCommand } from './turtle.js';

/** @typedef {import('./types.js').Command} Command */
/** @typedef {import('./types.js').History} History */

// Immutable undo/redo over the command list. Every function returns a new
// History (or the same one when nothing changes) and never mutates its input.

/** @returns {History} */
export function createHistory() {
  return { commands: [], cursor: 0 };
}

/**
 * Adds a confirmed command. Anything that had been undone is discarded.
 * @param {History} history
 * @param {Command} command
 * @returns {History}
 */
export function push(history, command) {
  validateCommand(command);
  return {
    commands: [...history.commands.slice(0, history.cursor), command],
    cursor: history.cursor + 1,
  };
}

/** @param {History} history */
export function canUndo(history) {
  return history.cursor > 0;
}

/** @param {History} history */
export function canRedo(history) {
  return history.cursor < history.commands.length;
}

/**
 * @param {History} history
 * @returns {History}
 */
export function undo(history) {
  return canUndo(history) ? { ...history, cursor: history.cursor - 1 } : history;
}

/**
 * @param {History} history
 * @returns {History}
 */
export function redo(history) {
  return canRedo(history) ? { ...history, cursor: history.cursor + 1 } : history;
}

/**
 * The commands currently in effect (what should be replayed and drawn).
 * @param {History} history
 * @returns {Command[]}
 */
export function activeCommands(history) {
  return history.commands.slice(0, history.cursor);
}
