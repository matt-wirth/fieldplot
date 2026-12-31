import { graph } from "./dist/graph.js";
const wave = (x, y) =>
  0.72 * Math.exp(-3 * (x * x + y * y)) +
  0.19 * Math.cos(6 * x - 3 * y) * Math.exp(-1.5 * (x * x + y * y)) +
  0.12 * Math.sin(6 * y);
export const cases = [
  {
    name: "Daily signal",
    kind: "Line",
    unit: "24 observations",
    make: () =>
      graph.line(
        [
          18, 19, 17, 23, 28, 26, 24, 31, 29, 36, 34, 39, 35, 31, 32, 27, 25,
          29, 22, 23, 20, 24, 22, 19,
        ],
        { y: { min: 10, max: 45 } },
      ),
  },
  {
    name: "Energy mix",
    kind: "Pie",
    unit: "4 categories",
    make: () =>
      graph.pie({
        labels: ["Solar", "Wind", "Hydro", "Storage"],
        values: [38, 28, 22, 12],
      }),
  },
  {
    name: "Generation share",
    kind: "Area",
    unit: "3 series · 48 samples",
    make: () =>
      graph.area(
        {
          series: ["Solar", "Wind", "Hydro"].map((name, k) => ({
            name,
            values: Array.from({ length: 48 }, (_, i) =>
              Math.round(10 + 8 * Math.sin(i / (6 + k) + k * 2)),
            ),
          })),
        },
        { mode: "share" },
      ),
  },
  {
    name: "Fine-line relief",
    kind: "Wireframe",
    unit: "81 × 81 samples",
    make: () =>
      graph.wireframe(
        Array.from({ length: 81 }, (_, j) =>
          Float32Array.from({ length: 81 }, (_, i) =>
            wave(i / 40 - 1, j / 40 - 1),
          ),
        ),
      ),
  },
  {
    name: "Layered basin",
    kind: "Volume",
    unit: "8 layers · 512 × 512 samples",
    make: (detail = 160, mode = "stack") => {
      const n = 512,
        base = Array.from({ length: n }, (_, j) =>
          Float32Array.from({ length: n }, (_, i) =>
            wave(i / 255.5 - 1, j / 255.5 - 1),
          ),
        );
      return graph.volume(
        {
          series: [
            "Basalt",
            "Shale",
            "Clay",
            "Silt",
            "Sand",
            "Gravel",
            "Loam",
            "Peat",
          ].map((name, k) => ({
            name,
            values: base.map((row, j) =>
              row.map(
                (v, i) =>
                  0.09 +
                  0.11 * (v + 0.5) +
                  0.035 * Math.sin((i + j) / (18 + k * 9) + k),
              ),
            ),
          })),
        },
        { detail, mode },
      );
    },
  },
  {
    name: "Impulse trace",
    kind: "Line",
    unit: "1,000,000 samples",
    make: () =>
      graph.line(
        Float32Array.from({ length: 1e6 }, (_, i) =>
          i === 510000 ? 4 : Math.sin(i * 0.00008) + 0.22 * Math.sin(i * 0.016),
        ),
      ),
  },
  {
    name: "Perforated sheet",
    kind: "Volume",
    unit: "2 layers · 49 × 49 · missing cells",
    make: () =>
      graph.volume({
        series: ["Substrate", "Deposit"].map((name, k) => ({
          name,
          values: Array.from({ length: 49 }, (_, j) =>
            Float32Array.from({ length: 49 }, (_, i) =>
              Math.hypot(i - 24, j - 24) < 7
                ? NaN
                : 0.22 + 0.12 * k + 0.15 * Math.cos(i * 0.11 + j * 0.06 + k),
            ),
          ),
        })),
      }),
  },
  {
    name: "Palette cycle",
    kind: "Pie",
    unit: "7 categories · 5 accents",
    make: () =>
      graph.pie(
        {
          labels: ["A", "B", "C", "D", "E", "F", "G"],
          values: [1, 1, 1, 1, 1, 1, 1],
        },
        {
          palette: [
            "#18262D",
            "#F4F4E9",
            "#72CBB7",
            "#F0A468",
            "#7EA5EE",
            "#D68BB0",
            "#D6C76A",
          ],
        },
      ),
  },
];
