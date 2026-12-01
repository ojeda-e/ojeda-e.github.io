import { PiYGReversed, YlGnBuReversed, bwr } from "./colormaps.js";
import { symmetricRange } from "./heatmap.js";

const fullRange = (values) => [Math.min(...values), Math.max(...values)];
const balancedRange = (values) => symmetricRange(Math.max(...values.map(Math.abs)));

export const VIEWS = {
  surface: { label: "Surface", quantity: "Height", unit: "Å", digits: 0, colormap: YlGnBuReversed, rangeOf: fullRange },
  mean: { label: "Mean", quantity: "Mean curvature", unit: "Å^−1", colormap: bwr, rangeOf: balancedRange },
  gaussian: { label: "Gaussian", quantity: "Gaussian curvature", unit: "Å^−2", colormap: PiYGReversed, rangeOf: balancedRange },
};

export const axisLabel = ({ quantity, unit }) => `${quantity} (${unit})`;
