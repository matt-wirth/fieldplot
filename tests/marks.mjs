import assert from "node:assert/strict";
import { graph } from "../dist/graph.js";
import { makeScene } from "../dist/marks-data.js";

const counts = makeScene(graph.histogram([0, 1, 2, 3, 4], { bins: 2 }));
assert.deepEqual(
  counts.marks.map((m) => m.label),
  ["[0, 2) · count 2", "[2, 4] · count 3"],
);
const signed = makeScene(
  graph.stackedBar({
    series: [
      { name: "A", values: [2, -3] },
      { name: "B", values: [4, -1] },
    ],
  }),
).marks;
assert.equal(signed[0].b[0], signed[2].a[0]);
assert.equal(signed[1].b[0], signed[3].a[0]);
const box = makeScene(
  graph.box({ series: [{ name: "A", values: [1, 2, 3, 4, 20] }] }),
);
assert.match(box.marks[0].label, /whiskers 1–4\nQ1 2 · median 3 · Q3 4/);
assert.match(box.marks[1].label, /outlier 20/);
const points = makeScene(
  graph.bubble({ x: [0, 1, 2], y: [1, 2, 3], size: [0, 1, 4] }),
).marks;
assert.equal(points.length, 2);
assert.equal(points[1].radius / points[0].radius, 2);
assert.throws(() => makeScene(graph.heatmap([[1, 2], [3]])));
assert.throws(() => makeScene(graph.scatter3d({ x: [1], y: [2], z: [] })));
assert.throws(() => makeScene(graph.histogram([], { bins: 4 })));

const groups = {
  series: [
    { name: "A", values: [2, -3] },
    { name: "B", values: [4, -1] },
  ],
};
for (const kind of ["bar", "column", "bar3d", "column3d"]) {
  const axis = kind.startsWith("bar") ? 0 : 1;
  const scene = makeScene(graph[kind](groups, { mode: "stack" }));
  const [a, b, c, d] = scene.marks;
  assert.equal(a.b[axis], c.a[axis]);
  assert.equal(b.b[axis], d.a[axis]);
  assert.equal(a.a[2], c.a[2]);
  const cluster = makeScene(graph[kind](groups, { mode: "cluster" }));
  const offset = scene.spatial ? 2 : 1 - axis;
  assert.ok(cluster.marks[0].b[offset] <= cluster.marks[2].a[offset]);
}
assert.deepEqual(
  graph.areaStacked(groups),
  graph.area(groups, { mode: "stack" }),
);
assert.deepEqual(
  graph.areaRatio(groups),
  graph.area(groups, { mode: "share" }),
);
