// @ts-check
import { createTurtleMarker } from './turtleMarker.js';
import { toSvg } from './coords.js';
import { DEFAULT_VIEW_WIDTH } from './camera.js';

/** @typedef {import('../core/types.js').Segment} Segment */
/** @typedef {import('../core/types.js').Pose} Pose */
/** @typedef {import('./camera.js').ViewBox} ViewBox */
/** @typedef {import('../core/geometry/graph.js').Graph} Graph */
/** @typedef {import('../core/geometry/faces.js').Face} Face */
/** @typedef {import('../core/geometry/faces.js').Outline} Outline */
/** @typedef {{ graph: Graph, faces: Face[], outlines: Outline[] }} DebugScene */

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Major grid line every N units. */
const MAJOR_GRID_EVERY = 5;

/**
 * Marker art is ~9 units tall; at the default view it should be ~0.9 grid
 * units. It is scaled with the view so it keeps the same size on screen.
 */
const TURTLE_SCALE_AT_DEFAULT = 0.1;

/**
 * Owns the SVG layers. Rendering is a full redraw of each layer: cheap at
 * our scale (tens of segments) and keeps the code trivially correct.
 * @param {SVGSVGElement} svg
 */
export function createStage(svg) {
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  const gridLayer = layer(svg, 'grid');
  const drawingLayer = layer(svg, 'drawing');
  const debugLayer = layer(svg, 'debug');
  const turtle = createTurtleMarker();
  svg.appendChild(turtle);

  /**
   * @param {{ view: ViewBox, segments: readonly Segment[], pose: Pose, debug?: DebugScene }} scene
   *   `debug` is only passed in debug mode.
   */
  function render({ view, segments, pose, debug }) {
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.width} ${view.height}`);
    renderGrid(gridLayer, view);
    renderSegments(drawingLayer, segments);
    debugLayer.replaceChildren();
    if (debug) renderDebug(debugLayer, debug, view);
    placeTurtle(turtle, pose, view);
  }

  return { render };
}

/**
 * DEBUG ONLY (`?debug` in the URL): each face tinted (holes left clear), each
 * graph edge in its own colour, corners as solid dots and straight-through
 * vertices as hollow ones. Hard-coded colours are fine here: never shown to players.
 * @param {SVGGElement} g
 * @param {DebugScene} scene
 * @param {ViewBox} view
 */
function renderDebug(g, { graph, faces, outlines }, view) {
  const radius = (0.12 * view.width) / DEFAULT_VIEW_WIDTH;
  /** @param {number[]} ids */
  const ring = (ids) => {
    const points = ids.map((id) => toSvg(graph.vertices[id]));
    return `M${points.map((p) => `${p.x} ${p.y}`).join('L')}Z`;
  };
  for (const f of faces) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', [f.vertices, ...f.holes.map((h) => outlines[h].vertices)].map(ring).join(''));
    path.setAttribute('fill', `hsl(${(f.id * 137.5 + 60) % 360} 80% 60% / 0.35)`);
    path.setAttribute('fill-rule', 'evenodd');
    g.appendChild(path);
  }
  const corners = new Set([...faces, ...outlines].flatMap((item) => item.corners));
  for (const e of graph.edges) {
    const a = toSvg(graph.vertices[e.a]);
    const b = toSvg(graph.vertices[e.b]);
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', String(a.x));
    line.setAttribute('y1', String(a.y));
    line.setAttribute('x2', String(b.x));
    line.setAttribute('y2', String(b.y));
    line.setAttribute('stroke', `hsl(${(e.id * 137.5) % 360} 85% 50%)`);
    g.appendChild(line);
  }
  for (const v of graph.vertices) {
    const p = toSvg(v);
    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', String(p.x));
    dot.setAttribute('cy', String(p.y));
    dot.setAttribute('r', String(radius));
    if (!corners.has(v.id)) dot.classList.add('straight');
    g.appendChild(dot);
  }
}

/**
 * @param {SVGSVGElement} svg
 * @param {string} className
 */
function layer(svg, className) {
  const g = document.createElementNS(SVG_NS, 'g');
  g.classList.add(className);
  svg.appendChild(g);
  return g;
}

/**
 * @param {SVGGElement} g
 * @param {ViewBox} view
 */
function renderGrid(g, view) {
  g.replaceChildren();
  const x0 = Math.floor(view.x);
  const x1 = Math.ceil(view.x + view.width);
  const y0 = Math.floor(view.y);
  const y1 = Math.ceil(view.y + view.height);

  for (let x = x0; x <= x1; x++) {
    g.appendChild(gridLine(x, y0, x, y1, x % MAJOR_GRID_EVERY === 0));
  }
  for (let y = y0; y <= y1; y++) {
    g.appendChild(gridLine(x0, y, x1, y, y % MAJOR_GRID_EVERY === 0));
  }
}

/**
 * @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2
 * @param {boolean} major
 */
function gridLine(x1, y1, x2, y2, major) {
  const line = document.createElementNS(SVG_NS, 'line');
  line.setAttribute('x1', String(x1));
  line.setAttribute('y1', String(y1));
  line.setAttribute('x2', String(x2));
  line.setAttribute('y2', String(y2));
  if (major) line.classList.add('major');
  return line;
}

/**
 * @param {SVGGElement} g
 * @param {readonly Segment[]} segments
 */
function renderSegments(g, segments) {
  g.replaceChildren();
  for (const s of segments) {
    const a = toSvg(s.from);
    const b = toSvg(s.to);
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', String(a.x));
    line.setAttribute('y1', String(a.y));
    line.setAttribute('x2', String(b.x));
    line.setAttribute('y2', String(b.y));
    g.appendChild(line);
  }
}

/**
 * SVG rotate() is clockwise on screen, which matches our heading convention.
 * @param {SVGGElement} turtle
 * @param {Pose} pose
 * @param {ViewBox} view
 */
function placeTurtle(turtle, pose, view) {
  const p = toSvg(pose);
  const scale = (TURTLE_SCALE_AT_DEFAULT * view.width) / DEFAULT_VIEW_WIDTH;
  turtle.setAttribute(
    'transform',
    `translate(${p.x} ${p.y}) rotate(${pose.heading}) scale(${scale})`,
  );
  turtle.classList.toggle('pen-up', !pose.penDown);
}
