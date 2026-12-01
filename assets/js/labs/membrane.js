import { gaussian, seededRandom } from "../random.js";

export const BOX = 200;
export const CENTRE = 0.5;
export const CORNER = 0;
export const TRUTH_BINS = 60;

export const PROTEIN = { x: BOX / 2, y: BOX / 2, radius: 36 };

const HEIGHT_NOISE = 1;

const TRUE_MODES = 2;
const WAVE = (2 * Math.PI) / BOX;
const RIDGE = 1e-9;

function fourierModes(limit) {
  const modes = [];
  for (let m = 0; m <= limit; m += 1) {
    for (let n = m === 0 ? 1 : -limit; n <= limit; n += 1) modes.push([m, n]);
  }
  return modes;
}

const parameterCount = (limit) => 1 + 2 * fourierModes(limit).length;

function basis(modes, x, y) {
  return [1, ...modes.flatMap(([m, n]) => {
    const phase = WAVE * (m * x + n * y);
    return [Math.cos(phase), Math.sin(phase)];
  })];
}

function trueMembrane(random) {
  const modes = fourierModes(TRUE_MODES);
  const weights = [0, ...modes.flatMap(([m, n]) => {
    const size = 6 / (m * m + n * n);
    return [size * gaussian(random), size * gaussian(random)];
  })];
  return { modes, weights };
}

function heightAt({ modes, weights }, x, y) {
  return basis(modes, x, y).reduce((sum, value, index) => sum + value * weights[index], 0);
}

const isInsideProtein = ({ x, y }) => Math.hypot(x - PROTEIN.x, y - PROTEIN.y) <= PROTEIN.radius;

function sampleLipids(membrane, count, random, hasProtein) {
  const lipids = [];
  while (lipids.length < count) {
    const x = random() * BOX;
    const y = random() * BOX;
    const lipid = { x, y, z: heightAt(membrane, x, y) + HEIGHT_NOISE * gaussian(random) };
    if (!hasProtein || !isInsideProtein(lipid)) lipids.push(lipid);
  }
  return lipids;
}

export function referenceSurface({ seed = 1, lipidCount = 0, hasProtein = false } = {}) {
  const random = seededRandom(`membrane ${seed}`);
  const membrane = trueMembrane(random);
  return { membrane, lipids: sampleLipids(membrane, lipidCount, random, hasProtein) };
}

function solveSymmetric(matrix, target) {
  const size = target.length;
  const lower = matrix.map((row) => row.slice());
  const solution = target.slice();
  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let sum = matrix[i][j];
      for (let k = 0; k < j; k += 1) sum -= lower[i][k] * lower[j][k];
      lower[i][j] = i === j ? Math.sqrt(sum) : sum / lower[j][j];
    }
  }
  for (let i = 0; i < size; i += 1) {
    for (let k = 0; k < i; k += 1) solution[i] -= lower[i][k] * solution[k];
    solution[i] /= lower[i][i];
  }
  for (let i = size - 1; i >= 0; i -= 1) {
    for (let k = i + 1; k < size; k += 1) solution[i] -= lower[k][i] * solution[k];
    solution[i] /= lower[i][i];
  }
  return solution;
}

export function fitFourier(lipids, limit) {
  const modes = fourierModes(limit);
  const size = parameterCount(limit);
  const matrix = Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => (i === j ? RIDGE * lipids.length : 0)));
  const target = new Array(size).fill(0);
  lipids.forEach(({ x, y, z }) => {
    const row = basis(modes, x, y);
    for (let i = 0; i < size; i += 1) {
      target[i] += row[i] * z;
      for (let j = 0; j < size; j += 1) matrix[i][j] += row[i] * row[j];
    }
  });
  return { modes, weights: solveSymmetric(matrix, target) };
}

function makeGrid(bins, valueAt) {
  return Array.from({ length: bins }, (_, i) => Array.from({ length: bins }, (_, j) => valueAt(i, j)));
}

function meanCurvature({ zx, zy, zxx, zyy, zxy }) {
  const slope = 1 + zx * zx + zy * zy;
  return ((1 + zx * zx) * zyy + (1 + zy * zy) * zxx - 2 * zx * zy * zxy) / (2 * slope ** 1.5);
}

function gaussianCurvature({ zx, zy, zxx, zyy, zxy }) {
  return (zxx * zyy - zxy * zxy) / (1 + zx * zx + zy * zy) ** 2;
}

function withCurvature(surface, derivativesAt) {
  const derivatives = makeGrid(surface.length, derivativesAt);
  const apply = (curvature) => derivatives.map((column) => column.map(curvature));
  return { surface, mean: apply(meanCurvature), gaussian: apply(gaussianCurvature) };
}

export function evaluateSeries(series, bins, offset) {
  const step = BOX / bins;
  const at = (index) => (index + offset) * step;
  const surface = makeGrid(bins, (i, j) => heightAt(series, at(i), at(j)));
  return withCurvature(surface, (i, j) => {
    let [zx, zy, zxx, zyy, zxy] = [0, 0, 0, 0, 0];
    series.modes.forEach(([m, n], index) => {
      const [kx, ky] = [WAVE * m, WAVE * n];
      const phase = kx * at(i) + ky * at(j);
      const [a, b] = [series.weights[1 + 2 * index], series.weights[2 + 2 * index]];
      const value = a * Math.cos(phase) + b * Math.sin(phase);
      const slope = b * Math.cos(phase) - a * Math.sin(phase);
      zx += kx * slope;
      zy += ky * slope;
      zxx -= kx * kx * value;
      zyy -= ky * ky * value;
      zxy -= kx * ky * value;
    });
    return { zx, zy, zxx, zyy, zxy };
  });
}

function differentiate(values, step) {
  const last = values.length - 1;
  return values.map((_, i) => {
    const [before, after] = [Math.max(i - 1, 0), Math.min(i + 1, last)];
    return (values[after] - values[before]) / ((after - before) * step);
  });
}

const transpose = (grid) => grid[0].map((_, j) => grid.map((row) => row[j]));
const alongY = (grid, step) => grid.map((row) => differentiate(row, step));
const alongX = (grid, step) => transpose(alongY(transpose(grid), step));

function withNumericalCurvature(surface, step = BOX / surface.length) {
  const [zx, zy] = [alongX(surface, step), alongY(surface, step)];
  const [zxx, zxy, zyy] = [alongX(zx, step), alongY(zx, step), alongY(zy, step)];
  return withCurvature(surface, (i, j) => ({ zx: zx[i][j], zy: zy[i][j], zxx: zxx[i][j], zyy: zyy[i][j], zxy: zxy[i][j] }));
}

const wrapAround = (values, border) => Array.from(
  { length: values.length + 2 * border },
  (_, index) => values[(index - border + values.length) % values.length],
);

export function curvatureWithBorder(surface, border) {
  const bordered = wrapAround(surface, border).map((column) => wrapAround(column, border));
  const derived = withNumericalCurvature(bordered, BOX / surface.length);
  const withoutBorder = (grid) => grid.slice(border, border + surface.length).map((column) => column.slice(border, border + surface.length));
  return { bordered, mean: withoutBorder(derived.mean), gaussian: withoutBorder(derived.gaussian) };
}

export function binLipids(lipids, bins) {
  const sums = makeGrid(bins, () => 0);
  const counts = makeGrid(bins, () => 0);
  lipids.forEach(({ x, y, z }) => {
    const [i, j] = [Math.floor((x / BOX) * bins), Math.floor((y / BOX) * bins)];
    sums[i][j] += z;
    counts[i][j] += 1;
  });
  return withNumericalCurvature(makeGrid(bins, (i, j) => (counts[i][j] ? sums[i][j] / counts[i][j] : NaN)));
}

function periodicDistance(a, b) {
  const distance = Math.abs(a - b);
  return Math.min(distance, BOX - distance);
}

function nearestHeights(lipids, bins) {
  const step = BOX / bins;
  return makeGrid(bins, (i, j) => {
    let nearest = { distance: Infinity, z: NaN };
    lipids.forEach(({ x, y, z }) => {
      const distance = Math.hypot(periodicDistance(x, i * step), periodicDistance(y, j * step));
      if (distance < nearest.distance) nearest = { distance, z };
    });
    return nearest.z;
  });
}

export const nearestLipids = (lipids, bins) => withNumericalCurvature(nearestHeights(lipids, bins));

function keepLongWaves(surface, shortestLength) {
  const bins = surface.length;
  const highest = Math.floor(bins / shortestLength);
  const waves = fourierModes(highest).filter(([m, n]) => Math.hypot(m, n) * shortestLength <= bins);
  const phaseAt = ([m, n], i, j) => (2 * Math.PI * (m * i + n * j)) / bins;
  const average = (weightAt) => surface.flatMap((column, i) => column.map((z, j) => z * weightAt(i, j)))
    .reduce((sum, value) => sum + value, 0) / bins ** 2;
  const weighted = waves.map((wave) => ({
    wave,
    cosine: 2 * average((i, j) => Math.cos(phaseAt(wave, i, j))),
    sine: 2 * average((i, j) => Math.sin(phaseAt(wave, i, j))),
  }));
  const mean = average(() => 1);
  return makeGrid(bins, (i, j) => weighted.reduce((sum, { wave, cosine, sine }) => {
    const phase = phaseAt(wave, i, j);
    return sum + cosine * Math.cos(phase) + sine * Math.sin(phase);
  }, mean));
}

export function filteredNearestLipids(lipids, bins, shortestLength) {
  const surface = nearestHeights(lipids, bins);
  return withNumericalCurvature(shortestLength ? keepLongWaves(surface, shortestLength) : surface);
}
