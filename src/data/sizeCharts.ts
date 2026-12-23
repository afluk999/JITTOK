/*
 * Copied from the size-chart photos uploaded with each product (December 2026).
 * If a chart photo changes, change the numbers here too.
 */
export type SizeChart = {
  slug: string;
  name: string;
  columns: string[];
  rows: Array<[string, ...number[]]>;
  tolerance?: string;
};

export const sizeCharts: SizeChart[] = [
  {
    slug: "ringer", name: "Ringer", columns: ["Chest", "Length"],
    rows: [["XS", 36, 25], ["S", 38, 26], ["M", 40, 27], ["L", 42, 28], ["XL", 44, 29], ["XXL", 46, 30]],
  },
  {
    slug: "waffle", name: "Waffle", columns: ["Chest", "Length", "Shoulder", "Sleeve"],
    rows: [["S", 45, 24, 23, 20.5], ["M", 47, 25, 24, 21.5], ["L", 49, 26, 25, 22.5], ["XL", 51, 27, 26, 23.5], ["XXL", 53, 28, 27, 24.5]],
    tolerance: "Can vary by 1 inch.",
  },
  {
    slug: "slub", name: "Slub (boxy fit)", columns: ["Chest", "Length"],
    rows: [["S", 46, 24], ["M", 48, 25], ["L", 50, 26], ["XL", 52, 27]],
    tolerance: "Can vary by 1 inch.",
  },
  {
    slug: "henley", name: "Henley", columns: ["Chest", "Length", "Sleeve"],
    rows: [["S", 42, 23, 23], ["M", 44, 24, 23.5], ["L", 46, 25, 24], ["XL", 48, 26, 24.5]],
    tolerance: "Can vary by half an inch.",
  },
];
