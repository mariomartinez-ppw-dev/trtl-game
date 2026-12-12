// @ts-check

/** @typedef {import('./graph.js').Graph} Graph */
/** @typedef {import('./graph.js').GraphVertex} GraphVertex */

/**
 * A closed region: the smallest area enclosed by lines, like one pane of a
 * window. This is what the child will later tap and colour.
 * @typedef {object} Face
 * @property {number} id
 * @property {number[]} vertices  Boundary as a closed walk, counter-clockwise
 *   (first vertex not repeated). A vertex may appear twice when the boundary
 *   touches itself at a single point.
 * @property {number[]} edges     edges[i] joins vertices[i] to vertices[i + 1].
 * @property {number[]} corners   `vertices` without the straight-through ones.
 * @property {number[]} holes     Ids of the outlines of shapes floating inside
 *   this face without touching it (e.g. a window drawn apart from the wall).
 * @property {number} area        Enclosed area minus the holes (grid units²).
 */

/**
 * The outer boundary of a group of connected regions, e.g. the silhouette of
 * a whole house no matter how its inside is divided.
 * @typedef {object} Outline
 * @property {number} id
 * @property {number[]} vertices  Closed walk, counter-clockwise.
 * @property {number[]} edges
 * @property {number[]} corners
 * @property {number[]} faces     Ids of the faces it encloses.
 * @property {number} area        Area enclosed by the outline (grid units²).
 */

/**
 * Turns that deviate less than this from a straight line (in degrees) do not
 * count as corners. Small on purpose: the validator decides about sloppy angles.
 */
export const DEFAULT_COLLINEAR_TOLERANCE = 2;

/** Numeric noise threshold for areas. */
const EPSILON = 1e-9;

/**
 * Finds every closed region of the graph and the outline of each connected
 * group of regions.
 *
 * Method: edges that are not part of any loop (dangling strokes, a line
 * joining two separate shapes) cannot enclose anything and are ignored. Then
 * each remaining edge is walked once in each direction, always taking the
 * sharpest left turn: a walk that closes counter-clockwise is a region, one
 * that closes clockwise is the outer boundary of its group.
 *
 * @param {Graph} graph
 * @param {{ collinearTolerance?: number }} [options]
 * @returns {{ faces: Face[], outlines: Outline[] }}
 */
export function extractFaces(graph, { collinearTolerance = DEFAULT_COLLINEAR_TOLERANCE } = {}) {
  const { vertices } = graph;
  const bridges = findBridges(graph);
  const edges = graph.edges.filter((e) => !bridges.has(e.id));

  // Outgoing half-edges of each vertex, sorted counter-clockwise by angle.
  /** @type {Map<number, { to: number, edge: number, angle: number }[]>} */
  const around = new Map();
  const addHalf = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ edge) => {
    const a = vertices[from];
    const b = vertices[to];
    const list = around.get(from) ?? [];
    list.push({ to, edge, angle: Math.atan2(b.y - a.y, b.x - a.x) });
    around.set(from, list);
  };
  for (const e of edges) {
    addHalf(e.a, e.b, e.id);
    addHalf(e.b, e.a, e.id);
  }
  for (const list of around.values()) list.sort((m, n) => m.angle - n.angle);

  const component = labelComponents(vertices.length, edges);

  // Walk every half-edge exactly once.
  /** @type {Set<string>} */
  const visited = new Set();
  /** @type {{ vertices: number[], edges: number[], area: number }[]} */
  const ccw = [];
  /** @type {{ vertices: number[], edges: number[], area: number }[]} */
  const cw = [];
  for (const e of edges) {
    for (const [start, next] of [
      [e.a, e.b],
      [e.b, e.a],
    ]) {
      if (visited.has(`${start}>${next}`)) continue;
      const walk = traceWalk(start, next, around, visited);
      const area = signedArea(walk.vertices.map((id) => vertices[id]));
      if (area > EPSILON) ccw.push({ ...walk, area });
      else if (area < -EPSILON) cw.push({ ...walk, area: -area });
    }
  }

  /** @type {Face[]} */
  const faces = ccw.map((w, id) => ({
    id,
    vertices: w.vertices,
    edges: w.edges,
    corners: simplifyCollinear(w.vertices, vertices, collinearTolerance),
    holes: [],
    area: w.area,
  }));

  /** @type {Outline[]} */
  const outlines = cw.map((w, id) => {
    // Reverse to counter-clockwise; edges shift accordingly.
    const vs = [...w.vertices].reverse();
    const es = [...w.edges].reverse();
    es.push(/** @type {number} */ (es.shift()));
    const c = component[vs[0]];
    return {
      id,
      vertices: vs,
      edges: es,
      corners: simplifyCollinear(vs, vertices, collinearTolerance),
      faces: faces.filter((f) => component[f.vertices[0]] === c).map((f) => f.id),
      area: w.area,
    };
  });

  // A group floating inside a region is a hole of the smallest region that
  // contains it (groups never cross: crossings would have joined them).
  const enclosed = faces.map((f) => f.area); // area before subtracting holes
  for (const o of outlines) {
    const probe = vertices[o.vertices[0]];
    let best = -1;
    for (const f of faces) {
      if (component[f.vertices[0]] === component[o.vertices[0]]) continue;
      if (best !== -1 && enclosed[f.id] >= enclosed[best]) continue;
      if (pointInPolygon(probe, f.vertices.map((id) => vertices[id]))) best = f.id;
    }
    if (best !== -1) {
      faces[best].holes.push(o.id);
      faces[best].area -= o.area;
    }
  }

  return { faces, outlines };
}

/**
 * Follows half-edges from start→next, at each vertex taking the edge just
 * clockwise of the one we arrived by (the sharpest left turn), until the
 * walk returns to its first half-edge.
 * @param {number} start
 * @param {number} next
 * @param {Map<number, { to: number, edge: number }[]>} around
 * @param {Set<string>} visited
 */
function traceWalk(start, next, around, visited) {
  /** @type {number[]} */
  const walkVertices = [];
  /** @type {number[]} */
  const walkEdges = [];
  let from = start;
  let to = next;
  while (!visited.has(`${from}>${to}`)) {
    visited.add(`${from}>${to}`);
    const out = /** @type {{ to: number, edge: number }[]} */ (around.get(from));
    walkVertices.push(from);
    walkEdges.push(/** @type {{ edge: number }} */ (out.find((h) => h.to === to)).edge);
    const list = /** @type {{ to: number }[]} */ (around.get(to));
    const back = list.findIndex((h) => h.to === from);
    const turn = list[(back - 1 + list.length) % list.length];
    from = to;
    to = turn.to;
  }
  return { vertices: walkVertices, edges: walkEdges };
}

/**
 * Edges whose removal disconnects the graph (Tarjan). They belong to no loop.
 * @param {Graph} graph
 * @returns {Set<number>} Edge ids.
 */
function findBridges(graph) {
  /** @type {{ to: number, edge: number }[][]} */
  const adjacency = graph.vertices.map(() => []);
  for (const e of graph.edges) {
    adjacency[e.a].push({ to: e.b, edge: e.id });
    adjacency[e.b].push({ to: e.a, edge: e.id });
  }
  const order = new Array(graph.vertices.length).fill(-1);
  const low = new Array(graph.vertices.length).fill(0);
  /** @type {Set<number>} */
  const bridges = new Set();
  let counter = 0;

  /** @param {number} v @param {number} viaEdge */
  const visit = (v, viaEdge) => {
    order[v] = low[v] = counter++;
    for (const { to, edge } of adjacency[v]) {
      if (edge === viaEdge) continue;
      if (order[to] === -1) {
        visit(to, edge);
        low[v] = Math.min(low[v], low[to]);
        if (low[to] > order[v]) bridges.add(edge);
      } else {
        low[v] = Math.min(low[v], order[to]);
      }
    }
  };
  for (let v = 0; v < graph.vertices.length; v++) if (order[v] === -1) visit(v, -1);
  return bridges;
}

/**
 * Connected-component label of every vertex.
 * @param {number} count
 * @param {{ a: number, b: number }[]} edges
 */
function labelComponents(count, edges) {
  const parent = Array.from({ length: count }, (_, i) => i);
  /** @param {number} i @returns {number} */
  const root = (i) => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  for (const e of edges) parent[root(e.a)] = root(e.b);
  return parent.map((_, i) => root(i));
}

/**
 * Removes the vertices where the boundary goes straight on (within
 * `toleranceDeg`), comparing against the last kept corner so that many tiny
 * bends cannot add up unnoticed.
 * @param {number[]} walk  Closed walk of vertex ids.
 * @param {readonly GraphVertex[]} vertices
 * @param {number} toleranceDeg
 * @returns {number[]}
 */
export function simplifyCollinear(walk, vertices, toleranceDeg) {
  const n = walk.length;
  const p = (/** @type {number} */ i) => vertices[walk[((i % n) + n) % n]];
  const turn = (/** @type {GraphVertex} */ a, /** @type {GraphVertex} */ b, /** @type {GraphVertex} */ c) => {
    const ux = b.x - a.x;
    const uy = b.y - a.y;
    const vx = c.x - b.x;
    const vy = c.y - b.y;
    return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) * (180 / Math.PI);
  };

  // Start from the sharpest corner: it is certainly kept.
  let start = 0;
  let sharpest = -1;
  for (let i = 0; i < n; i++) {
    const t = turn(p(i - 1), p(i), p(i + 1));
    if (t > sharpest) {
      sharpest = t;
      start = i;
    }
  }

  const kept = [start];
  for (let k = 1; k < n; k++) {
    const i = start + k;
    if (turn(p(kept[kept.length - 1]), p(i), p(i + 1)) > toleranceDeg) kept.push(i);
  }
  return kept.map((i) => walk[i % n]);
}

/**
 * Shoelace formula: positive for counter-clockwise polygons (y up).
 * @param {{ x: number, y: number }[]} pts
 */
export function signedArea(pts) {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

/**
 * Even-odd ray casting. Points exactly on the boundary are not expected here.
 * @param {{ x: number, y: number }} p
 * @param {{ x: number, y: number }[]} polygon
 */
function pointInPolygon(p, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}
