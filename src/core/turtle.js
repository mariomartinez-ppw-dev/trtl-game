// @ts-check
/** @typedef {import('./types.js').Pose} Pose */
/** @typedef {import('./types.js').Point} Point */
/** @typedef {import('./types.js').Command} Command */

/** @type {Readonly<Pose>} */
export const INITIAL_POSE = Object.freeze({ x: 0, y: 0, heading: 0, penDown: true });

/** Largest angle a single turn command may have, in degrees. */
export const MAX_TURN_ANGLE = 360;

/**
 * Wraps a heading into [0, 360). Rounds away float noise (e.g. 89.99999999999999)
 * so that headings built from simple angles stay exact.
 * @param {number} degrees
 * @returns {number}
 */
export function normalizeHeading(degrees) {
  const wrapped = ((degrees % 360) + 360) % 360;
  const cleaned = Math.round(wrapped * 1e9) / 1e9;
  return cleaned === 360 ? 0 : cleaned + 0; // `+ 0` turns -0 into 0
}

/**
 * Unit vector for a heading (0 = up, clockwise positive, y up).
 * Multiples of 90° return exact values so squares close without float error.
 * @param {number} heading
 * @returns {{ dx: number, dy: number }}
 */
export function headingToVector(heading) {
  const h = normalizeHeading(heading);
  switch (h) {
    case 0:
      return { dx: 0, dy: 1 };
    case 90:
      return { dx: 1, dy: 0 };
    case 180:
      return { dx: 0, dy: -1 };
    case 270:
      return { dx: -1, dy: 0 };
    default: {
      const rad = (h * Math.PI) / 180;
      return { dx: Math.sin(rad), dy: Math.cos(rad) };
    }
  }
}

/**
 * Throws if the command is malformed. Rules:
 * - forward/back: finite distance > 0
 * - left/right: finite angle in (0, 360]
 * - penUp/penDown: no parameters (repeating the current state is allowed)
 * @param {unknown} command
 * @returns {asserts command is Command}
 */
export function validateCommand(command) {
  if (typeof command !== 'object' || command === null) {
    throw new TypeError('Command must be an object');
  }
  const cmd = /** @type {Record<string, unknown>} */ (command);
  switch (cmd.type) {
    case 'forward':
    case 'back':
      if (!isPositiveNumber(cmd.distance)) {
        throw new RangeError(`${cmd.type}: distance must be a finite number > 0`);
      }
      return;
    case 'left':
    case 'right':
      if (!isPositiveNumber(cmd.angle) || /** @type {number} */ (cmd.angle) > MAX_TURN_ANGLE) {
        throw new RangeError(`${cmd.type}: angle must be a number in (0, ${MAX_TURN_ANGLE}]`);
      }
      return;
    case 'penUp':
    case 'penDown':
      return;
    default:
      throw new TypeError(`Unknown command type: ${String(cmd.type)}`);
  }
}

/**
 * Applies one command to a pose. Pure: never mutates its input.
 * @param {Pose} pose
 * @param {Command} command
 * @returns {{ pose: Pose, segment: { from: Point, to: Point } | null }}
 */
export function applyCommand(pose, command) {
  validateCommand(command);

  switch (command.type) {
    case 'forward':
    case 'back': {
      const sign = command.type === 'forward' ? 1 : -1;
      const { dx, dy } = headingToVector(pose.heading);
      const to = {
        x: pose.x + sign * dx * command.distance,
        y: pose.y + sign * dy * command.distance,
      };
      const segment = pose.penDown ? { from: { x: pose.x, y: pose.y }, to } : null;
      return { pose: { ...pose, ...to }, segment };
    }
    case 'left':
    case 'right': {
      const delta = command.type === 'right' ? command.angle : -command.angle;
      return { pose: { ...pose, heading: normalizeHeading(pose.heading + delta) }, segment: null };
    }
    case 'penUp':
      return { pose: { ...pose, penDown: false }, segment: null };
    case 'penDown':
      return { pose: { ...pose, penDown: true }, segment: null };
  }
}

/** @param {unknown} value */
function isPositiveNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}
