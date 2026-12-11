import { describe, it, expect } from 'vitest';
import { buildGraph, DEFAULT_SNAP_TOLERANCE } from '../../../src/core/geometry/graph.js';
import { segmentIntersection } from '../../../src/core/geometry/intersect.js';
import { replay } from '../../../src/core/replay.js';

// ---------- helpers ----------

/** Segment from raw coordinates; commandIndex defaults to its position. */
const seg = (x1, y1, x2, y2, commandIndex = 0) => ({
  from: { x: x1, y: y1 },
  to: { x: x2, y: y2 },
  commandIndex,
});

/** Numbers segments in order, like replay() would. */
const segs = (...list) => list.map((s, i) => ({ ...s, commandIndex: i }));

const fd = (distance) => ({ type: 'forward', distance });
const bk = (distance) => ({ type: 'back', distance });
const rt = (angle) => ({ type: 'right', angle });
const lt = (angle) => ({ type: 'left', angle });
const pu = { type: 'penUp' };
const pd = { type: 'penDown' };
const repeat = (n, cmds) => Array.from({ length: n }, () => cmds).flat();
const graphOf = (commands) => buildGraph(replay(commands).segments);

const r6 = (n) => Math.round(n * 1e6) / 1e6 + 0;
const key = (v) => `${r6(v.x)},${r6(v.y)}`;

/**
 * Order- and id-independent description of a graph: sorted vertex
 * coordinates and sorted edges as coordinate pairs.
 */
function canonical(graph) {
  const pos = new Map(graph.vertices.map((v) => [v.id, key(v)]));
  const vertices = graph.vertices.map(key).sort();
  const edges = graph.edges
    .map((e) => [pos.get(e.a), pos.get(e.b)].sort().join(' | '))
    .sort();
  return { vertices, edges };
}

const vertexAt = (graph, x, y) =>
  graph.vertices.find((v) => Math.abs(v.x - x) < 1e-9 && Math.abs(v.y - y) < 1e-9);

// ---------- intersections ----------

describe('segmentIntersection', () => {
  const p = (x, y) => ({ x, y });

  it('finds a crossing', () => {
    expect(segmentIntersection(p(-1, -1), p(1, 1), p(-1, 1), p(1, -1))).toEqual({ x: 0, y: 0 });
  });

  it('finds a touch at an endpoint', () => {
    expect(segmentIntersection(p(0, 0), p(2, 0), p(2, 0), p(2, 3))).toEqual({ x: 2, y: 0 });
  });

  it('returns null for separate or parallel segments', () => {
    expect(segmentIntersection(p(0, 0), p(1, 0), p(2, 1), p(3, 5))).toBeNull();
    expect(segmentIntersection(p(0, 0), p(4, 0), p(0, 1), p(4, 1))).toBeNull();
    expect(segmentIntersection(p(0, 0), p(4, 0), p(2, 0), p(6, 0))).toBeNull(); // collinear
  });
});

// ---------- graph ----------

describe('buildGraph: basics', () => {
  it('is empty for no segments', () => {
    expect(buildGraph([])).toEqual({ vertices: [], edges: [] });
  });

  it('turns one segment into two vertices and one edge', () => {
    const g = buildGraph([seg(0, 0, 0, 3)]);
    expect(g.vertices).toEqual([
      { id: 0, x: 0, y: 0 },
      { id: 1, x: 0, y: 3 },
    ]);
    expect(g.edges).toEqual([{ id: 0, a: 0, b: 1, sources: [0] }]);
  });

  it('a closed square has 4 vertices and 4 edges', () => {
    const g = graphOf(repeat(4, [fd(3), rt(90)]));
    expect(g.vertices).toHaveLength(4);
    expect(g.edges).toHaveLength(4);
  });

  it('a square drawn with unit steps keeps the intermediate points', () => {
    // Collinear simplification is a later step (increment 05).
    const g = graphOf(repeat(4, [...repeat(3, [fd(1)]), rt(90)]));
    expect(g.vertices).toHaveLength(12);
    expect(g.edges).toHaveLength(12);
  });

  it('ignores pen-up moves', () => {
    const g = graphOf([fd(2), pu, fd(5), pd, fd(1)]);
    expect(g.edges).toHaveLength(2);
    expect(g.vertices).toHaveLength(4);
  });

  it('records which commands drew each edge', () => {
    const g = graphOf([fd(2), rt(90), fd(3)]);
    expect(g.edges.map((e) => e.sources)).toEqual([[0], [2]]);
  });
});

describe('buildGraph: crossings and junctions', () => {
  it('splits two crossing lines (X) at the crossing', () => {
    const g = buildGraph(segs(seg(-1, -1, 1, 1), seg(-1, 1, 1, -1)));
    expect(g.vertices).toHaveLength(5);
    expect(g.edges).toHaveLength(4);
    expect(vertexAt(g, 0, 0)).toBeDefined();
  });

  it('splits a line where another one ends on it (T)', () => {
    const g = buildGraph(segs(seg(0, 0, 4, 0), seg(2, 0, 2, 3)));
    expect(g.vertices).toHaveLength(4);
    expect(g.edges).toHaveLength(3);
  });

  it('splits a line where an earlier one ends on it (T drawn the other way)', () => {
    const g = buildGraph(segs(seg(2, 0, 2, 3), seg(0, 0, 4, 0)));
    expect(g.vertices).toHaveLength(4);
    expect(g.edges).toHaveLength(3);
  });
});

describe('buildGraph: non-grid shapes', () => {
  it('closes a triangle whose end point carries float noise', () => {
    const g = graphOf(repeat(3, [fd(5), rt(120)]));
    expect(g.vertices).toHaveLength(3);
    expect(g.edges).toHaveLength(3);
  });

  it('splits a five-pointed star at its 5 inner crossings', () => {
    const g = graphOf(repeat(5, [fd(6), rt(144)]));
    expect(g.vertices).toHaveLength(10); // 5 tips + 5 crossings
    expect(g.edges).toHaveLength(15); // each line cut into 3
  });
});

describe('buildGraph: overlaps', () => {
  it('a retraced line is a single edge with both sources', () => {
    const g = graphOf([fd(3), bk(3)]);
    expect(g.edges).toEqual([{ id: 0, a: 0, b: 1, sources: [0, 1] }]);
  });

  it('splits partially overlapping lines and merges the shared part', () => {
    const g = buildGraph(segs(seg(0, 0, 4, 0), seg(2, 0, 6, 0)));
    expect(canonical(g).edges).toEqual(['0,0 | 2,0', '2,0 | 4,0', '4,0 | 6,0']);
    const shared = g.edges.find((e) => e.sources.length === 2);
    expect(shared?.sources).toEqual([0, 1]);
  });

  it('handles a line contained inside another', () => {
    const g = buildGraph(segs(seg(0, 0, 6, 0), seg(2, 0, 4, 0)));
    expect(g.edges).toHaveLength(3);
  });

  it('a roof whose base retraces the top of the square adds no duplicate edge', () => {
    const square = [seg(0, 0, 0, 4), seg(0, 4, 4, 4), seg(4, 4, 4, 0), seg(4, 0, 0, 0)];
    const roof = [seg(0, 4, 4, 4), seg(4, 4, 2, 6), seg(2, 6, 0, 4)];
    const g = buildGraph(segs(...square, ...roof));
    expect(g.vertices).toHaveLength(5);
    expect(g.edges).toHaveLength(6);
  });
});

describe('buildGraph: small gaps (tolerance)', () => {
  it(`closes a gap smaller than ${DEFAULT_SNAP_TOLERANCE}, keeping the earlier point`, () => {
    const g = buildGraph(
      segs(seg(0, 0, 0, 3), seg(0, 3, 3, 3), seg(3, 3, 3, 0), seg(3, 0, 0.2, 0)),
    );
    expect(g.vertices).toHaveLength(4);
    expect(g.edges).toHaveLength(4);
    expect(vertexAt(g, 0, 0)).toBeDefined();
  });

  it('leaves a gap larger than the tolerance open', () => {
    const g = buildGraph(
      segs(seg(0, 0, 0, 3), seg(0, 3, 3, 3), seg(3, 3, 3, 0), seg(3, 0, 0.3, 0)),
    );
    expect(g.vertices).toHaveLength(5);
    expect(g.edges).toHaveLength(4);
  });

  it('snaps a newer endpoint that stops just short of an existing line onto it', () => {
    const g = buildGraph(segs(seg(0, 0, 4, 0), seg(2, 3, 2, 0.2)));
    expect(g.edges).toHaveLength(3);
    expect(vertexAt(g, 2, 0)).toBeDefined();
  });

  it('bends a newer line through an existing endpoint lying next to it', () => {
    const g = buildGraph(segs(seg(2, 3, 2, 0.2), seg(0, 0, 4, 0)));
    expect(g.edges).toHaveLength(3);
    expect(vertexAt(g, 2, 0.2)).toBeDefined(); // the earlier point did not move
  });

  it('drops a line shorter than the tolerance', () => {
    const g = buildGraph(segs(seg(0, 0, 3, 0), seg(3, 0, 3, 0.1)));
    expect(g.edges).toHaveLength(1);
    expect(g.vertices).toHaveLength(2);
  });

  it('accepts a custom tolerance', () => {
    const open = segs(seg(0, 0, 3, 0), seg(3, 0.4, 3, 3));
    expect(buildGraph(open).vertices).toHaveLength(4);
    expect(buildGraph(open, { snapTolerance: 0.5 }).vertices).toHaveLength(3);
  });
});

describe('buildGraph: independence from how the shape was drawn', () => {
  const house = canonical(
    graphOf([...repeat(4, [fd(4), rt(90)]), fd(4), rt(45), fd(2 * Math.SQRT2), rt(90), fd(2 * Math.SQRT2)]),
  );

  it('a square drawn clockwise or counter-clockwise gives the same graph', () => {
    const cw = graphOf(repeat(4, [fd(3), rt(90)]));
    // Counter-clockwise square over the same area: face right, then turn left.
    const ccw = graphOf([rt(90), ...repeat(4, [fd(3), lt(90)])]);
    expect(canonical(ccw)).toEqual(canonical(cw));
  });

  it('the house drawn roof-first gives the same graph as walls-first', () => {
    const roofFirst = graphOf([
      pu, fd(4), pd,
      rt(45), fd(2 * Math.SQRT2), rt(90), fd(2 * Math.SQRT2), rt(135),
      fd(4), lt(90), fd(4), lt(90), fd(4), lt(90), fd(4),
    ]);
    expect(canonical(roofFirst)).toEqual(house);
  });

  it('the house with its walls drawn as unit steps still has the same corners', () => {
    const steps = graphOf([
      ...repeat(4, [...repeat(4, [fd(1)]), rt(90)]),
      fd(4), rt(45), fd(2 * Math.SQRT2), rt(90), fd(2 * Math.SQRT2),
    ]);
    for (const v of house.vertices) expect(canonical(steps).vertices).toContain(v);
  });

  it('is deterministic', () => {
    const commands = [fd(3), rt(120), fd(3), rt(120), fd(5), lt(30), bk(2)];
    expect(graphOf(commands)).toEqual(graphOf(commands));
  });
});
