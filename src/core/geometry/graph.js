// @ts-check
import { distance, projectOnSegment } from './vec.js';
import { segmentIntersection } from './intersect.js';

/** @typedef {import('../types.js').Segment} Segment */
/** @typedef {import('../types.js').Point} Point */

/**
 * @typedef {object} GraphVertex
 * @property {number} id
 * @property {number} x
 * @property {number} y
 */

/**
 * @typedef {object} GraphEdge
 * @property {number} id
 * @property {number} a          Vertex id.
 * @property {number} b          Vertex id.
 * @property {number[]} sources  Indices of the commands that drew this edge (sorted).
 */

/**
 * @typedef {object} Graph
 * @property {GraphVertex[]} vertices
 * @property {GraphEdge[]} edges
 */

/** Largest gap (in grid units) that still counts as "touching". */
export const DEFAULT_SNAP_TOLERANCE = 0.25;

/** Numeric noise threshold. */
const EPSILON = 1e-9;

/**
 * Turns the drawn segments into a planar graph: every crossing or touching
 * point is a vertex and no stretch of line is counted twice. The segments
 * themselves are never modified; the graph is a derived representation.
 *
 * Snapping rule: the earlier-drawn geometry wins. A newer endpoint snaps to an
 * existing vertex, or onto an existing line; a newer line passing next to an
 * existing vertex bends through it.
 *
 * O(n²) over segments, which is instant for the tens of lines a drawing has.
 *
 * @param {readonly Segment[]} segments  In drawing order.
 * @param {{ snapTolerance?: number }} [options]
 * @returns {Graph}
 */
export function buildGraph(segments, { snapTolerance = DEFAULT_SNAP_TOLERANCE } = {}) {
  /** @type {{ id: number, x: number, y: number, birth: number }[]} */
  const vertices = [];

  /**
   * Nearest vertex within tolerance, or a new one at p.
   * @param {Point} p
   * @param {number} birth  Order of the segment that introduces this point.
   */
  const findOrCreate = (p, birth) => {
    let best = -1;
    let bestDistance = Infinity;
    for (const v of vertices) {
      const d = distance(v, p);
      if (d <= snapTolerance && d < bestDistance) {
        best = v.id;
        bestDistance = d;
      }
    }
    if (best !== -1) return best;
    vertices.push({ id: vertices.length, x: p.x, y: p.y, birth });
    return vertices.length - 1;
  };

  // 1. Endpoints become vertices (snapping to earlier ones). Lines that
  //    collapse to a single point (shorter than the tolerance) are dropped.
  const lines = segments
    .map((s, order) => ({
      a: findOrCreate(s.from, order),
      b: findOrCreate(s.to, order),
      source: s.commandIndex,
      order,
    }))
    .filter((l) => l.a !== l.b);

  // 2. A newer vertex lying next to an older line moves onto that line.
  for (const v of vertices) {
    for (const l of lines) {
      if (l.order >= v.birth) break; // lines are in drawing order
      if (l.a === v.id || l.b === v.id) continue;
      const p = projectOnSegment(v, vertices[l.a], vertices[l.b]);
      if (p.t > 0 && p.t < 1 && p.distance > EPSILON && p.distance <= snapTolerance) {
        v.x = p.point.x;
        v.y = p.point.y;
        break;
      }
    }
  }

  // 3. Crossings become vertices.
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const li = lines[i];
      const lj = lines[j];
      const p = segmentIntersection(vertices[li.a], vertices[li.b], vertices[lj.a], vertices[lj.b]);
      if (p) findOrCreate(p, lj.order);
    }
  }

  // 4. Split every line at the vertices lying on it (this also handles
  //    T-junctions and collinear overlaps).
  /** @type {{ a: number, b: number, source: number }[]} */
  const pieces = [];
  for (const l of lines) {
    const A = vertices[l.a];
    const B = vertices[l.b];
    const cuts = [
      { t: 0, id: l.a },
      { t: 1, id: l.b },
    ];
    for (const v of vertices) {
      if (v.id === l.a || v.id === l.b) continue;
      const p = projectOnSegment(v, A, B);
      if (p.t > 0 && p.t < 1 && p.distance <= snapTolerance) cuts.push({ t: p.t, id: v.id });
    }
    cuts.sort((m, n) => m.t - n.t);
    for (let k = 0; k + 1 < cuts.length; k++) {
      if (cuts[k].id !== cuts[k + 1].id) {
        pieces.push({ a: cuts[k].id, b: cuts[k + 1].id, source: l.source });
      }
    }
  }

  // 5. Merge duplicated pieces (retraced or overlapping lines).
  /** @type {Map<string, { a: number, b: number, sources: Set<number> }>} */
  const unique = new Map();
  for (const p of pieces) {
    const key = p.a < p.b ? `${p.a}-${p.b}` : `${p.b}-${p.a}`;
    const existing = unique.get(key);
    if (existing) existing.sources.add(p.source);
    else unique.set(key, { a: p.a, b: p.b, sources: new Set([p.source]) });
  }

  // 6. Drop vertices that ended up unused and renumber ids compactly.
  const used = new Set();
  for (const e of unique.values()) used.add(e.a).add(e.b);
  /** @type {Map<number, number>} */
  const newId = new Map();
  /** @type {GraphVertex[]} */
  const outVertices = [];
  for (const v of vertices) {
    if (!used.has(v.id)) continue;
    newId.set(v.id, outVertices.length);
    outVertices.push({ id: outVertices.length, x: v.x, y: v.y });
  }

  /** @type {GraphEdge[]} */
  const outEdges = [...unique.values()].map((e, id) => ({
    id,
    a: /** @type {number} */ (newId.get(e.a)),
    b: /** @type {number} */ (newId.get(e.b)),
    sources: [...e.sources].sort((m, n) => m - n),
  }));

  return { vertices: outVertices, edges: outEdges };
}
