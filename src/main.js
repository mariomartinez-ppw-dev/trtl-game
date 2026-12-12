// @ts-check
import { createHistory, push, undo, redo, canUndo, canRedo, activeCommands } from './core/history.js';
import { replay } from './core/replay.js';
import { computeBounds } from './core/bounds.js';
import { buildGraph } from './core/geometry/graph.js';
import { extractFaces } from './core/geometry/faces.js';
import { computeView } from './render/camera.js';
import { createStage } from './render/stage.js';
import { createControls } from './ui/controls.js';

/** @typedef {import('./core/types.js').History} History */

const svg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (document.getElementById('stage')));
const bar = /** @type {HTMLElement} */ (document.getElementById('controls'));
const historyBox = /** @type {HTMLElement} */ (document.getElementById('history'));

// Developer view: add `?debug` to the URL to see the geometry the game derives.
const DEBUG = new URLSearchParams(location.search).has('debug');
const debugInfo = DEBUG ? document.createElement('div') : null;
if (debugInfo) {
  debugInfo.id = 'debug-info';
  svg.parentElement?.appendChild(debugInfo);
}

// Build session: the history is the only state. Everything else is derived.
/** @type {History} */
let history = createHistory();

const stage = createStage(svg);
const controls = createControls(bar, historyBox, {
  onCommand(command) {
    history = push(history, command);
    update();
  },
  onUndo() {
    history = undo(history);
    update();
  },
  onRedo() {
    history = redo(history);
    update();
  },
});

function update() {
  const { pose, segments } = replay(activeCommands(history));
  const { width, height } = svg.getBoundingClientRect();
  const aspect = width > 0 && height > 0 ? width / height : 1;
  const view = computeView(computeBounds(segments, pose), aspect);

  const graph = DEBUG ? buildGraph(segments) : undefined;
  const regions = graph ? extractFaces(graph) : undefined;
  if (debugInfo && graph && regions) {
    debugInfo.textContent =
      `vertices ${graph.vertices.length} · edges ${graph.edges.length}` +
      ` · faces ${regions.faces.length} · outlines ${regions.outlines.length}`;
  }

  const debug = graph && regions ? { graph, ...regions } : undefined;
  stage.render({ view, segments, pose, debug });
  controls.update({ canUndo: canUndo(history), canRedo: canRedo(history), penDown: pose.penDown });
}

// Re-fit when the drawing area changes size (rotation, window resize).
new ResizeObserver(update).observe(svg);
update();
