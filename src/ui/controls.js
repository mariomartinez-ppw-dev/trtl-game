// @ts-check
/** @typedef {import('../core/types.js').Command} Command */

// TEMPORARY controls (increment 03). Fixed steps only; they will be replaced
// by the protractor (07) and the distance guide (08).

/**
 * @typedef {object} ControlHandlers
 * @property {(command: Command) => void} onCommand
 * @property {() => void} onUndo
 * @property {() => void} onRedo
 */

/**
 * @typedef {object} ControlState
 * @property {boolean} canUndo
 * @property {boolean} canRedo
 * @property {boolean} penDown
 */

/** @type {{ symbol: string, label: string, command: Command }[][]} */
const ROWS = [
  [
    { symbol: '↓', label: 'Back 1', command: { type: 'back', distance: 1 } },
    { symbol: '↑', label: 'Forward 1', command: { type: 'forward', distance: 1 } },
  ],
  [
    { symbol: '↺', label: 'Left 90°', command: { type: 'left', angle: 90 } },
    { symbol: '↺', label: 'Left 45°', command: { type: 'left', angle: 45 } },
    { symbol: '↻', label: 'Right 45°', command: { type: 'right', angle: 45 } },
    { symbol: '↻', label: 'Right 90°', command: { type: 'right', angle: 90 } },
  ],
];

/**
 * Builds the bottom control bar and the undo/redo overlay.
 * @param {HTMLElement} bar        Container for the bottom rows.
 * @param {HTMLElement} historyBox Container for undo/redo.
 * @param {ControlHandlers} handlers
 */
export function createControls(bar, historyBox, handlers) {
  /** @type {ControlState} */
  let state = { canUndo: false, canRedo: false, penDown: true };

  const rows = ROWS.map((row) =>
    row.map((def) => button(def.symbol, def.label, () => handlers.onCommand(def.command))),
  );

  // The pen button acts on the current state: it shows what tapping will do.
  const penButton = button('✎', '', () =>
    handlers.onCommand({ type: state.penDown ? 'penUp' : 'penDown' }),
  );
  rows[0].push(penButton);

  for (const row of rows) {
    const div = document.createElement('div');
    div.className = 'control-row';
    div.append(...row);
    bar.appendChild(div);
  }

  const undoButton = button('⟲', 'Undo', handlers.onUndo);
  const redoButton = button('⟳', 'Redo', handlers.onRedo);
  historyBox.append(undoButton, redoButton);

  /** @param {ControlState} next */
  function update(next) {
    state = next;
    undoButton.disabled = !state.canUndo;
    redoButton.disabled = !state.canRedo;
    setLabel(penButton, state.penDown ? 'Pen up' : 'Pen down');
    penButton.classList.toggle('active', !state.penDown);
  }

  return { update };
}

/**
 * @param {string} symbol
 * @param {string} label
 * @param {() => void} onClick
 */
function button(symbol, label, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  const s = document.createElement('span');
  s.className = 'symbol';
  s.setAttribute('aria-hidden', 'true');
  s.textContent = symbol;
  const l = document.createElement('span');
  l.className = 'label';
  l.textContent = label;
  b.append(s, l);
  b.addEventListener('click', onClick);
  return b;
}

/**
 * @param {HTMLButtonElement} b
 * @param {string} text
 */
function setLabel(b, text) {
  const l = b.querySelector('.label');
  if (l) l.textContent = text;
}
