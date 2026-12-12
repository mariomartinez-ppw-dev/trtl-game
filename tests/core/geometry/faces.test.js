import { describe, it, expect } from 'vitest';
import { buildGraph } from '../../../src/core/geometry/graph.js';
import { extractFaces, signedArea, simplifyCollinear } from '../../../src/core/geometry/faces.js';
import { replay } from '../../../src/core/replay.js';

// ---------- helpers ----------

const fd = (distance) => ({ type: 'forward', distance });
const bk = (distance) => ({ type: 'back', distance });
const rt = (angle) => ({ type: 'right', angle });
const lt = (angle) => ({ type: 'left', angle });
const pu = { type: 'penUp' };
const pd = { type: 'penDown' };
const repeat = (n, cmds) => Array.from({ length: n }, () => cmds).flat();

const analyse = (commands) => {
  const graph = buildGraph(replay(commands).segments);
  return { graph, ...extractFaces(graph) };
};

const r6 = (n) => Math.round(n * 1e6) / 1e6 + 0;
const at = (graph) => (id) => `${r6(graph.vertices[id].x)},${r6(graph.vertices[id].y)}`;

/** Corners as coordinates, rotated to start at the smallest, so walks compare regardless of start. */
const cornersOf = (graph, item) => {
  const list = item.corners.map(at(graph));
  const first = list.indexOf([...list].sort()[0]);
  return [...list.slice(first), ...list.slice(0, first)];
};

const areas = (faces) => faces.map((f) => r6(f.area)).sort((a, b) => a - b);

// Shapes
const square = (n) => repeat(4, [fd(n), rt(90)]);
// Walls (4×4) then a roof sitting on the top side.
const house = [...square(4), fd(4), rt(30), fd(4), rt(120), fd(4)];

// ---------- basics ----------

describe('extractFaces: basics', () => {
  it('finds nothing for an empty drawing or open strokes', () => {
    expect(analyse([])).toMatchObject({ faces: [], outlines: [] });
    expect(analyse([fd(3), rt(90), fd(3), rt(90), fd(3)])).toMatchObject({ faces: [], outlines: [] });
  });

  it('a square is one face and one outline', () => {
    const { graph, faces, outlines } = analyse(square(3));
    expect(faces).toHaveLength(1);
    expect(outlines).toHaveLength(1);
    expect(faces[0].area).toBeCloseTo(9);
    expect(outlines[0].area).toBeCloseTo(9);
    expect(outlines[0].faces).toEqual([0]);
    expect(cornersOf(graph, faces[0])).toEqual(['0,0', '3,0', '3,3', '0,3']);
  });

  it('face and outline walks are counter-clockwise and consistent with their edges', () => {
    const { graph, faces, outlines } = analyse(house);
    for (const item of [...faces, ...outlines]) {
      const pts = item.vertices.map((id) => graph.vertices[id]);
      expect(signedArea(pts)).toBeGreaterThan(0);
      item.edges.forEach((edgeId, i) => {
        const e = graph.edges[edgeId];
        const ends = [item.vertices[i], item.vertices[(i + 1) % item.vertices.length]].sort();
        expect([e.a, e.b].sort()).toEqual(ends);
      });
    }
  });

  it('a triangle with a float-noise closure is a face', () => {
    const { faces } = analyse(repeat(3, [fd(3), rt(120)]));
    expect(faces).toHaveLength(1);
    expect(faces[0].corners).toHaveLength(3);
    expect(faces[0].area).toBeCloseTo((Math.sqrt(3) / 4) * 9);
  });

  it('a gap within tolerance still closes', () => {
    const { faces } = analyse([fd(3), rt(90), fd(3), rt(90), fd(3), rt(90), fd(2.85)]);
    expect(faces).toHaveLength(1);
  });

  it('a gap beyond tolerance does not close', () => {
    const { faces } = analyse([fd(3), rt(90), fd(3), rt(90), fd(3), rt(90), fd(2.5)]);
    expect(faces).toHaveLength(0);
  });
});

// ---------- the house ----------

describe('extractFaces: house', () => {
  it('walls + roof are two faces inside one pentagon outline', () => {
    const { graph, faces, outlines } = analyse(house);
    expect(areas(faces)).toEqual([r6(4 * Math.sqrt(3)), 16]);
    expect(outlines).toHaveLength(1);
    expect(outlines[0].faces.sort()).toEqual([0, 1]);
    expect(outlines[0].corners).toHaveLength(5);
    expect(outlines[0].area).toBeCloseTo(16 + 4 * Math.sqrt(3));
    const roof = faces.find((f) => f.corners.length === 3);
    expect(cornersOf(graph, roof)).toEqual(['0,4', '4,4', '2,7.464102']);
  });

  it('drawn roof-first gives the same regions', () => {
    // Roof from (0,4) round to (0,4), then walls down, along the floor and up.
    const roofFirst = [pu, fd(4), pd, rt(30), fd(4), rt(120), fd(4), rt(120), fd(4), lt(90), fd(4), lt(90), fd(4), lt(90), fd(4)];
    const { faces, outlines } = analyse(roofFirst);
    expect(areas(faces)).toEqual([r6(4 * Math.sqrt(3)), 16]);
    expect(outlines).toHaveLength(1);
    expect(outlines[0].corners).toHaveLength(5);
  });

  it('walls drawn in unit steps still have 4 corners (collinear points simplified)', () => {
    const { faces } = analyse([...repeat(4, [...repeat(4, [fd(1)]), rt(90)]), fd(4), rt(30), fd(4), rt(120), fd(4)]);
    const walls = faces.find((f) => Math.abs(f.area - 16) < 1e-6);
    expect(walls.vertices.length).toBeGreaterThan(4);
    expect(walls.corners).toHaveLength(4);
  });

  it('a door touching the floor splits the walls into two regions', () => {
    // Door 1 wide, 2 tall, from (1.5, 0).
    // House ends at (4,4) heading 150°.
    const withDoor = [...house, pu, rt(30), fd(4), rt(90), fd(2.5), pd, rt(90), fd(2), rt(90), fd(1), rt(90), fd(2)];
    const { faces, outlines } = analyse(withDoor);
    expect(areas(faces)).toEqual([2, r6(4 * Math.sqrt(3)), 14]);
    expect(outlines).toHaveLength(1);
    expect(outlines[0].corners).toHaveLength(5);
  });

  it('a window floating inside the walls is a hole', () => {
    // Window 1×1 from (1,1) to (2,2).
    const withWindow = [...house, pu, rt(30), fd(2), rt(90), fd(2), pd, ...repeat(4, [fd(1), lt(90)])];
    const { faces, outlines } = analyse(withWindow);
    expect(outlines).toHaveLength(2);
    const window = outlines.find((o) => Math.abs(o.area - 1) < 1e-6);
    const walls = faces.find((f) => f.holes.length > 0);
    expect(walls.holes).toEqual([window.id]);
    expect(walls.area).toBeCloseTo(15);
    expect(areas(faces)).toEqual([1, r6(4 * Math.sqrt(3)), 15]);
  });

  it('a disconnected roof is a separate outline', () => {
    const apart = [...square(4), pu, fd(5), pd, rt(30), fd(4), rt(120), fd(4), rt(120), fd(4)];
    const { faces, outlines } = analyse(apart);
    expect(faces).toHaveLength(2);
    expect(outlines).toHaveLength(2);
    for (const o of outlines) expect(o.faces).toHaveLength(1);
  });
});

// ---------- strokes that enclose nothing ----------

describe('extractFaces: lines outside any loop', () => {
  it('ignores a dangling stroke (e.g. a chimney line) inside or outside', () => {
    const inside = [...square(4), fd(2), rt(90), fd(1)];
    const outside = [...square(4), lt(90), fd(2)];
    for (const cmds of [inside, outside]) {
      const { graph, faces, outlines } = analyse(cmds);
      expect(faces).toHaveLength(1);
      expect(faces[0].area).toBeCloseTo(16);
      expect(cornersOf(graph, faces[0])).toEqual(['0,0', '4,0', '4,4', '0,4']);
      expect(outlines[0].corners).toHaveLength(4);
    }
  });

  it('a line joining two separate squares encloses nothing', () => {
    const joined = [...square(2), rt(90), pu, fd(2), pd, fd(2), ...repeat(4, [fd(2), lt(90)])];
    const { faces, outlines } = analyse(joined);
    expect(faces).toHaveLength(2);
    expect(outlines).toHaveLength(2);
  });
});

// ---------- crossings ----------

describe('extractFaces: crossings and touching shapes', () => {
  it('a square with both diagonals has 4 triangles', () => {
    const { faces, outlines } = analyse([...square(4), rt(45), fd(4 * Math.SQRT2), lt(135), fd(4), lt(135), fd(4 * Math.SQRT2)]);
    expect(areas(faces)).toEqual([4, 4, 4, 4]);
    expect(outlines).toHaveLength(1);
  });

  it('a five-pointed star has a pentagon and five points', () => {
    const { faces, outlines } = analyse(repeat(5, [fd(5), rt(144)]));
    expect(faces).toHaveLength(6);
    expect(faces.filter((f) => f.corners.length === 3)).toHaveLength(5);
    expect(faces.filter((f) => f.corners.length === 5)).toHaveLength(1);
    expect(outlines[0].corners).toHaveLength(10);
  });

  it('two squares touching at one corner: two faces, one outline through that corner twice', () => {
    const { faces, outlines } = analyse([...square(2), rt(180), ...square(2)]);
    expect(areas(faces)).toEqual([4, 4]);
    expect(outlines).toHaveLength(1);
    expect(outlines[0].vertices).toHaveLength(8);
    expect(new Set(outlines[0].vertices).size).toBe(7);
  });

  it('a retraced edge does not create an empty region', () => {
    const { faces } = analyse([...square(3), fd(3), bk(3)]);
    expect(faces).toHaveLength(1);
  });

  it('nested holes go to the smallest enclosing region', () => {
    // 9×9, 5×5 and 1×1 squares centred on (4.5, 4.5).
    const nested = [
      ...square(9),
      pu, rt(90), fd(2), lt(90), fd(2), pd, ...square(5),
      pu, rt(90), fd(2), lt(90), fd(2), pd, ...square(1),
    ];
    const { faces, outlines } = analyse(nested);
    const big = faces.find((f) => Math.abs(f.area - (81 - 25)) < 1e-6);
    const middle = faces.find((f) => Math.abs(f.area - (25 - 1)) < 1e-6);
    const small = faces.find((f) => Math.abs(f.area - 1) < 1e-6);
    expect(big && middle && small).toBeTruthy();
    const outline = (a) => outlines.find((o) => Math.abs(o.area - a) < 1e-6).id;
    expect(big.holes).toEqual([outline(25)]);
    expect(middle.holes).toEqual([outline(1)]);
    expect(small.holes).toEqual([]);
  });
});

// ---------- independence from drawing order ----------

describe('extractFaces: independence from how the shape was drawn', () => {
  it('clockwise and counter-clockwise squares give the same region', () => {
    const a = analyse(square(3));
    const b = analyse(repeat(4, [fd(3), lt(90)]));
    expect(cornersOf(b.graph, b.faces[0]).length).toBe(4);
    expect(b.faces[0].area).toBeCloseTo(a.faces[0].area);
  });

  it('is deterministic', () => {
    expect(analyse(house)).toEqual(analyse(house));
  });
});

// ---------- simplification ----------

describe('simplifyCollinear', () => {
  const v = (pts) => pts.map(([x, y], id) => ({ id, x, y }));

  it('keeps real corners and drops straight-through points', () => {
    const vertices = v([[0, 0], [1, 0], [2, 0], [2, 2], [0, 2], [0, 1]]);
    expect(simplifyCollinear([0, 1, 2, 3, 4, 5], vertices, 2).sort()).toEqual([0, 2, 3, 4]);
  });

  it('keeps a slight bend above the tolerance', () => {
    const bend = 5 * (Math.PI / 180);
    const vertices = v([[0, 0], [2, 0], [2 + 2 * Math.cos(bend), 2 * Math.sin(bend)], [2, 4]]);
    expect(simplifyCollinear([0, 1, 2, 3], vertices, 2)).toHaveLength(4);
    expect(simplifyCollinear([0, 1, 2, 3], vertices, 10)).toHaveLength(3);
  });

  it('does not let many tiny bends add up', () => {
    // A 10-step arc turning 1° each step: 9° in total, so a middle corner survives.
    const pts = [[0, 0]];
    let heading = 0;
    for (let i = 0; i < 10; i++) {
      heading += (1 * Math.PI) / 180;
      const [x, y] = pts[pts.length - 1];
      pts.push([x + Math.cos(heading), y + Math.sin(heading)]);
    }
    pts.push([5, -5]);
    const vertices = v(pts);
    const kept = simplifyCollinear(vertices.map((p) => p.id), vertices, 2);
    expect(kept.length).toBeGreaterThan(3);
  });
});
