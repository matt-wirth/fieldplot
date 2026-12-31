import { graph } from "./dist/graph.js";
const wave = (x, y) =>
  0.72 * Math.exp(-3 * (x * x + y * y)) +
  0.19 * Math.cos(6 * x - 3 * y) * Math.exp(-1.5 * (x * x + y * y)) +
  0.12 * Math.sin(6 * y);
const generation = {
  series: ["Solar", "Wind", "Hydro"].map((name, k) => ({
    name,
    values: Array.from({ length: 48 }, (_, i) =>
      Math.round(10 + 8 * Math.sin(i / (6 + k) + k * 2)),
    ),
  })),
};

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
    name: "Area ratio",
    kind: "Area ratio",
    unit: "3 series · 48 samples",
    make: () => graph.area(generation, { mode: "ratio" }),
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

const quarters = ["Q1", "Q2", "Q3", "Q4"];
const sales = { labels: quarters, values: [31, 48, 39, 57] };
const regionalSales = {
  labels: quarters,
  series: [
    { name: "North", values: [18, 25, 21, 30] },
    { name: "South", values: [13, 23, 18, 27] },
  ],
};
const x = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const y = [4, 6, 4, 8, 6, 9, 7, 10, 11, 8, 13, 12];
const z = [2, 7, 3, 4, 8, 5, 9, 6, 3, 7, 4, 8];
const size = [3, 7, 4, 16, 8, 12, 18, 9, 15, 5, 20, 10];
const samples = Array.from(
  { length: 240 },
  (_, i) =>
    Math.sin(i * 1.17) * 3 + Math.cos(i * 0.61) * 3 + Math.sin(i * 0.23) * 2,
);
const runs = {
  series: [
    { name: "A", values: [7, 8, 9, 9, 10, 11, 12, 18] },
    { name: "B", values: [10, 11, 12, 13, 13, 14, 16] },
    { name: "C", values: [6, 8, 10, 11, 12, 14, 15] },
  ],
};
const activity = Array.from({ length: 8 }, (_, j) =>
  Array.from({ length: 14 }, (_, i) =>
    Math.round(20 + 18 * Math.sin(i * 0.45 + j * 0.55) * Math.cos(j * 0.35)),
  ),
);
cases.push(
  {
    name: "Quarterly sales",
    kind: "Bar",
    unit: "4 quarters",
    make: () => graph.bar(sales),
  },
  {
    name: "Quarterly columns",
    kind: "Column",
    unit: "4 quarters",
    make: () => graph.column(sales),
  },
  {
    name: "Stacked regions",
    kind: "Stacked bar",
    unit: "2 regions",
    make: () => graph.bar(regionalSales, { mode: "stack" }),
  },
  {
    name: "Clustered regions",
    kind: "Clustered bar",
    unit: "2 regions",
    make: () => graph.bar(regionalSales, { mode: "cluster" }),
  },
  {
    name: "Regional bars in 3D",
    kind: "3D bar",
    unit: "2 × 4 bars",
    make: () => graph.bar(regionalSales, { dimensions: 3 }),
  },
  {
    name: "Regional columns in 3D",
    kind: "3D column",
    unit: "2 × 4 columns",
    make: () => graph.column(regionalSales, { dimensions: 3 }),
  },
  {
    name: "Paired readings",
    kind: "Scatter",
    unit: "12 observations",
    make: () => graph.scatter({ x, y }),
  },
  {
    name: "Spatial readings",
    kind: "3D scatter",
    unit: "12 observations",
    make: () => graph.scatter({ x, y, z }, { dimensions: 3 }),
  },
  {
    name: "Weighted readings",
    kind: "Bubble",
    unit: "Area by size",
    make: () => graph.bubble({ x, y, size }),
  },
  {
    name: "Weighted spatial readings",
    kind: "3D bubble",
    unit: "Area by size",
    make: () => graph.bubble({ x, y, z, size }, { dimensions: 3 }),
  },
  {
    name: "Run distributions",
    kind: "Box",
    unit: "3 groups",
    make: () => graph.box(runs),
  },
  {
    name: "Sample frequencies",
    kind: "Histogram",
    unit: "240 observations",
    make: () => graph.histogram(samples, { bins: 12 }),
  },
  {
    name: "Activity grid",
    kind: "Heatmap",
    unit: "8 × 14 cells",
    make: () => graph.heatmap(activity),
  },
  {
    name: "Area",
    kind: "Area",
    unit: "6 observations",
    make: () => graph.area([18, 19, 17, 23, 28, 26]),
  },
  {
    name: "Stacked area",
    kind: "Stacked area",
    unit: "3 series · 48 samples",
    make: () => graph.area(generation, { mode: "stack" }),
  },
  {
    name: "Stacked columns",
    kind: "Column",
    unit: "2 regions",
    make: () => graph.column(regionalSales, { mode: "stack" }),
  },
  {
    name: "Clustered columns",
    kind: "Column",
    unit: "2 regions",
    make: () => graph.column(regionalSales, { mode: "cluster" }),
  },
  {
    name: "Stacked 3D bars",
    kind: "3D bar",
    unit: "2 regions",
    make: () => graph.bar(regionalSales, { dimensions: 3, mode: "stack" }),
  },
  {
    name: "Stacked 3D columns",
    kind: "3D column",
    unit: "2 regions",
    make: () => graph.column(regionalSales, { dimensions: 3, mode: "stack" }),
  },
);

const forecast = {
  x: [1, 2, 3, 4, 5, 6, 7, 8],
  series: [
    { name: "Observed", values: [20, 23, 22, 27, 25, 29, 31, 30] },
    {
      name: "Forecast",
      values: [21, 22, 24, 24, 27, 28, 29, 32],
      band: {
        low: [19, 20, 22, 21, 24, 25, 25, 28],
        high: [23, 24, 26, 27, 30, 31, 33, 36],
      },
    },
  ],
};
const relief = Array.from({ length: 45 }, (_, j) =>
  Array.from({ length: 45 }, (_, i) => wave(i / 22 - 1, j / 22 - 1)),
);
const changes = {
  start: 80,
  labels: ["Sales", "Returns", "Freight", "Renewals"],
  values: [32, -12, -7, 19],
};
cases.push(
  {
    name: "Observed and forecast",
    kind: "Line",
    unit: "2 series · forecast interval",
    make: () => graph.line(forecast),
  },
  {
    name: "Contour relief",
    kind: "Contour",
    unit: "45 × 45 elevations",
    make: () => graph.contour(relief),
  },
  {
    name: "Balance changes",
    kind: "Waterfall",
    unit: "4 changes",
    make: () => graph.waterfall(changes),
  },
);
