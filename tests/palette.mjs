import assert from "node:assert/strict";
import { resolvePalette } from "../dist/core.js";
const defaults = resolvePalette();
const slots = [
  "#18262D",
  "#F4F4E9",
  "#72CBB7",
  "#F0A468",
  "#7EA5EE",
  "#D68BB0",
  "#D6C76A",
];
const theme = resolvePalette({ palette: slots });
assert.deepEqual(
  Array.from({ length: 7 }, (_, i) => theme.category(i)),
  [...slots.slice(2), slots[2], slots[3]],
);
assert.deepEqual(resolvePalette({ palette: [] }).accents, defaults.accents);
assert.deepEqual(
  resolvePalette({ palette: slots.slice(0, 2) }).accents,
  defaults.accents,
);
assert.equal(resolvePalette({ palette: ["#000000"] }).foreground, "#ffffff");
assert.equal(resolvePalette({ palette: ["#ffffff"] }).foreground, "#000000");
assert.equal(
  resolvePalette({ palette: slots.slice(0, 3) }).category(5),
  slots[2],
);
assert.equal(resolvePalette({ colors: slots }).category(0), slots[0]);
assert.equal(
  resolvePalette({ colors: slots, palette: [] }).category(0),
  defaults.category(0),
);
for (const invalid of [["red"], ["#fff"], ["#01020x"], Array(2), "#ffffff"])
  assert.throws(() => resolvePalette({ palette: invalid }));
assert.throws(() => resolvePalette({ colors: [] }));
