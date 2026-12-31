import assert from "node:assert/strict";
import { intercept } from "../dist/intercepts.js";
import { scale } from "../dist/line.js";
const curve = (values) => [{ name: "Profile", values }];
const x = scale(0, 4),
  y = scale(0, 2),
  samples = [0, 1, 2, 3, 4];
assert.equal(
  intercept({ y: 0.5 }, x, y, samples, curve([0, 2, 0, 2, 0])),
  "y = 1\nProfile · x = 0.5, 1.5, 2.5, 3.5",
);
assert.equal(
  intercept({ y: 0.5 }, x, y, samples, curve([0, 1, 1, 1, 0])),
  "y = 1\nProfile · x = 1–3",
);
assert.equal(
  intercept({ x: 0.375 }, x, y, samples, curve([0, 1, NaN, 2, 1])),
  "x = 1.5\nNo intersection",
);
assert.equal(
  intercept({ y: 0.5 }, x, y, samples, curve([0, NaN, 2, 2, 2])),
  "y = 1\nNo intersection",
);
const log = scale(1, 100, { scale: "log" });
assert.equal(
  intercept({ x: 0.5 }, log, log, [1, 100], curve([1, 100])),
  "x = 10\nProfile = 10",
);
assert.equal(
  intercept({ y: 0.5 }, log, log, [1, 100], curve([1, 100])),
  "y = 10\nProfile · x = 10",
);
assert.equal(
  intercept({ y: 0.5 }, x, scale(0, 2e-15), [0, 4], curve([0, 2e-15])),
  "y = 1e-15\nProfile · x = 2",
);
