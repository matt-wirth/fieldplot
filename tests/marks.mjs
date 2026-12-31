import assert from "node:assert/strict";
import { graph } from "../dist/graph.js";
import { makeScene } from "../dist/marks-data.js";

const counts = makeScene(graph.histogram([0, 1, 2, 3, 4], { bins: 2 }));
assert.deepEqual(
  counts.marks.map((m) => m.label),
  ["[0, 2) · count 2", "[2, 4] · count 3"],
);
const signed = makeScene(
  graph.bar(
    {
      series: [
        { name: "A", values: [2, -3] },
        { name: "B", values: [4, -1] },
      ],
    },
    { mode: "stack" },
  ),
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
assert.throws(() =>
  makeScene(graph.scatter({ x: [1], y: [2], z: [] }, { dimensions: 3 })),
);
assert.throws(() => makeScene(graph.histogram([], { bins: 4 })));

const groups = {
  series: [
    { name: "A", values: [2, -3] },
    { name: "B", values: [4, -1] },
  ],
};
for (const dimensions of [2, 3])
  for (const kind of ["bar", "column"]) {
    const axis = kind.startsWith("bar") ? 0 : 1;
    const scene = makeScene(graph[kind](groups, { dimensions, mode: "stack" }));
    const [a, b, c, d] = scene.marks;
    assert.equal(a.b[axis], c.a[axis]);
    assert.equal(b.b[axis], d.a[axis]);
    assert.equal(a.a[2], c.a[2]);
    const cluster = makeScene(
      graph[kind](groups, { dimensions, mode: "cluster" }),
    );
    const offset = scene.spatial ? 2 : 1 - axis;
    assert.ok(cluster.marks[0].b[offset] <= cluster.marks[2].a[offset]);
  }
for (const obsolete of [
  "stackedBar",
  "clusteredBar",
  "areaRatio",
  "areaStacked",
  "bar3d",
  "column3d",
  "scatter3d",
  "bubble3d",
])
  assert.equal(graph[obsolete], undefined);
const waterfall = makeScene(
  graph.waterfall({ start: 5, labels: ["Up", "Down"], values: [2, -10] }),
);
assert.deepEqual(
  waterfall.marks.filter((m) => !m.connector).map((m) => m.label),
  [
    "Start · 5",
    "Up · change 2 · total 7",
    "Down · change -10 · total -3",
    "End · -3",
  ],
);
const contour = makeScene(
  graph.contour(
    [
      [0, 2],
      [0, 2],
    ],
    { levels: [1] },
  ),
);
assert.equal(contour.marks.length, 1);
assert.equal(contour.marks[0].a[0], 0.5);
assert.equal(contour.marks[0].b[0], 0.5);
assert.equal(
  makeScene(
    graph.contour(
      [
        [0, NaN],
        [0, 2],
      ],
      { levels: [1] },
    ),
  ).marks.length,
  0,
);
assert.equal(
  makeScene(
    graph.contour(
      [
        [0, 3],
        [3, 0],
      ],
      { levels: [1] },
    ),
  ).marks.length,
  2,
);
