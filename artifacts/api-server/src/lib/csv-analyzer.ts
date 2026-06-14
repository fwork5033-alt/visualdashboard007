import { parse } from "csv-parse/sync";
import * as fs from "fs";

export interface ParsedCSV {
  headers: string[];
  rows: Record<string, string>[];
}

export interface ColumnStats {
  column: string;
  mean: number | null;
  median: number | null;
  mode: number | null;
  stdDeviation: number | null;
  min: number | null;
  max: number | null;
  missingPct: number;
}

export function parseCSV(filePath: string): ParsedCSV {
  const content = fs.readFileSync(filePath, "utf-8");
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  const headers = records.length > 0 ? Object.keys(records[0]) : [];
  return { headers, rows: records };
}

function numericValues(rows: Record<string, string>[], col: string): number[] {
  return rows
    .map((r) => parseFloat(r[col]))
    .filter((v) => !isNaN(v) && isFinite(v));
}

function mean(vals: number[]): number | null {
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function median(vals: number[]): number | null {
  if (!vals.length) return null;
  const sorted = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function mode(vals: number[]): number | null {
  if (!vals.length) return null;
  const freq = new Map<number, number>();
  for (const v of vals) freq.set(v, (freq.get(v) ?? 0) + 1);
  let maxFreq = 0;
  let modeVal: number | null = null;
  for (const [v, f] of freq) {
    if (f > maxFreq) {
      maxFreq = f;
      modeVal = v;
    }
  }
  return modeVal;
}

function stdDev(vals: number[]): number | null {
  const m = mean(vals);
  if (m === null || vals.length < 2) return null;
  const variance = vals.reduce((acc, v) => acc + (v - m) ** 2, 0) / vals.length;
  return Math.sqrt(variance);
}

export function computeColumnStats(rows: Record<string, string>[], headers: string[]): ColumnStats[] {
  return headers.map((col) => {
    const nums = numericValues(rows, col);
    const total = rows.length;
    const missing = rows.filter(
      (r) => r[col] === undefined || r[col] === null || r[col].trim() === ""
    ).length;

    return {
      column: col,
      mean: mean(nums),
      median: median(nums),
      mode: mode(nums),
      stdDeviation: stdDev(nums),
      min: nums.length ? Math.min(...nums) : null,
      max: nums.length ? Math.max(...nums) : null,
      missingPct: total > 0 ? (missing / total) * 100 : 0,
    };
  });
}

export function computeOverallStats(rows: Record<string, string>[], headers: string[]) {
  const totalCells = rows.length * headers.length;
  let missingCount = 0;
  let allNums: number[] = [];

  for (const col of headers) {
    for (const row of rows) {
      if (row[col] === undefined || row[col] === null || row[col].trim() === "") {
        missingCount++;
      }
    }
    allNums = allNums.concat(numericValues(rows, col));
  }

  const avg = mean(allNums) ?? 0;
  const sd = stdDev(allNums) ?? 0;
  const missingPct = totalCells > 0 ? (missingCount / totalCells) * 100 : 0;

  return { average: avg, stdDeviation: sd, missingValuesPct: missingPct };
}

export function computeChartData(rows: Record<string, string>[], headers: string[]) {
  const numericCols = headers.filter((h) => {
    const nums = numericValues(rows, h);
    return nums.length > rows.length * 0.5;
  });

  const labelCol = headers.find((h) => !numericCols.includes(h)) ?? headers[0];

  const maxPoints = 12;
  const step = Math.max(1, Math.floor(rows.length / maxPoints));
  const sampledRows = rows.filter((_, i) => i % step === 0).slice(0, maxPoints);

  const lineLabels = sampledRows.map((r) => r[labelCol] ?? String(rows.indexOf(r)));
  const lineSeries = numericCols.slice(0, 3).map((col) => ({
    name: col,
    data: sampledRows.map((r) => parseFloat(r[col]) || 0),
  }));

  const barLabels = sampledRows.map((r) => r[labelCol] ?? "");
  const barSeries = numericCols.slice(0, 2).map((col) => ({
    name: col,
    data: sampledRows.map((r) => parseFloat(r[col]) || 0),
  }));

  const pieHeaders = numericCols.slice(0, 5);
  const pieLabels = pieHeaders.length > 0 ? pieHeaders : headers.slice(0, 5);
  const pieValues = pieLabels.map((h) => {
    const nums = numericValues(rows, h);
    return nums.length > 0 ? Math.abs(mean(nums) ?? 0) : 0;
  });

  const histCol = numericCols[0] ?? headers[0];
  const histNums = numericValues(rows, histCol);
  const histogramData = buildHistogram(histNums, 10);

  const heatmapCols = numericCols.slice(0, 6);
  const matrix = buildCorrelationMatrix(rows, heatmapCols);

  return {
    lineChart: {
      labels: lineSeries.length > 0 ? lineLabels : [],
      series: lineSeries,
    },
    barChart: {
      labels: barSeries.length > 0 ? barLabels : [],
      series: barSeries,
    },
    pieChart: {
      labels: pieLabels,
      values: pieValues,
    },
    histogram: histogramData,
    correlationHeatmap: {
      columns: heatmapCols,
      matrix,
    },
  };
}

function buildHistogram(vals: number[], bins: number): { buckets: string[]; counts: number[] } {
  if (vals.length === 0) return { buckets: [], counts: [] };
  const mn = Math.min(...vals);
  const mx = Math.max(...vals);
  const range = mx - mn || 1;
  const binSize = range / bins;
  const counts = new Array(bins).fill(0);
  for (const v of vals) {
    const idx = Math.min(Math.floor((v - mn) / binSize), bins - 1);
    counts[idx]++;
  }
  const buckets = counts.map((_, i) => {
    const lo = mn + i * binSize;
    const hi = lo + binSize;
    return `${lo.toFixed(1)}-${hi.toFixed(1)}`;
  });
  return { buckets, counts };
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const mx = xs.slice(0, n).reduce((a, b) => a + b, 0) / n;
  const my = ys.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) ** 2;
    dy += (ys[i] - my) ** 2;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
}

function buildCorrelationMatrix(rows: Record<string, string>[], cols: string[]): number[][] {
  const data = cols.map((c) => numericValues(rows, c));
  return cols.map((_, i) =>
    cols.map((_, j) => {
      const r = pearsonCorrelation(data[i], data[j]);
      return parseFloat(r.toFixed(3));
    })
  );
}
