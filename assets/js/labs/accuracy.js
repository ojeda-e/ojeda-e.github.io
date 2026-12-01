const rootMeanSquare = (values) => Math.sqrt(values.reduce((sum, value) => sum + value * value, 0) / values.length);

export function relativeError(grid, truth, isIncluded = () => true) {
  const differences = grid
    .flatMap((column, i) => column.map((value, j) => ({ i, j, difference: value - truth[i][j] })))
    .filter(({ i, j, difference }) => !Number.isNaN(difference) && isIncluded(i, j))
    .map(({ difference }) => difference);
  return differences.length ? rootMeanSquare(differences) / rootMeanSquare(truth.flat()) : NaN;
}

export const asPercentage = (share) => `${Math.round(100 * share)}%`;

export function describeError(grid, truth) {
  const error = relativeError(grid, truth);
  return Number.isNaN(error) ? "undefined" : `error ${asPercentage(error)}`;
}
