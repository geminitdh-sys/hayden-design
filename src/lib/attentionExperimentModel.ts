export type ExperimentKind = "fixation" | "scanpath" | "aoi";
export type Point = { x: number; y: number };

export const scanNodes: Point[] = [
  { x: 0.16, y: 0.55 }, { x: 0.36, y: 0.26 }, { x: 0.52, y: 0.73 },
  { x: 0.72, y: 0.3 }, { x: 0.85, y: 0.65 },
];

export const aoiRegions = [
  { x: 0.08, y: 0.2, width: 0.43, height: 0.65 },
  { x: 0.55, y: 0.2, width: 0.37, height: 0.29 },
  { x: 0.55, y: 0.55, width: 0.37, height: 0.3 },
];

export function appendVisit(visits: number[], index: number): number[] {
  return visits.at(-1) === index ? visits : [...visits, index].slice(-8);
}

/** Largest-remainder rounding keeps the three displayed dwell shares at 100%. */
export function dwellShares(durations: number[]): number[] {
  const total = durations.reduce((sum, value) => sum + value, 0);
  if (!total) return durations.map(() => 0);
  const exact = durations.map(value => value / total * 100);
  const rounded = exact.map(Math.floor);
  const order = exact.map((value, index) => ({ index, remainder: value - rounded[index] }))
    .sort((a, b) => b.remainder - a.remainder);
  const remaining = 100 - rounded.reduce((sum, value) => sum + value, 0);
  for (let i = 0; i < remaining; i += 1) rounded[order[i].index] += 1;
  return rounded;
}
