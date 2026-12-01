import { asPercentage, relativeError } from "./accuracy.js";
import { choice, controls, htmlElement, readout } from "./controls.js";
import { CORNER, curvatureWithBorder, evaluateSeries, referenceSurface } from "./membrane.js";
import { scaledHeatmap } from "./scaled-heatmap.js";
import { VIEWS } from "./views.js";

const SEED = 3;
const BINS = 20;
const EDGE = 2;
const BORDERS = [
  { label: "No padding", value: 0 },
  { label: "1 bin", value: 1 },
  { label: "2 bins", value: 2 },
  { label: "3 bins", value: 3 },
];
const WIDEST_BORDER = Math.max(...BORDERS.map(({ value }) => value));

const isEdge = (i, j) => Math.min(i, j, BINS - 1 - i, BINS - 1 - j) < EDGE;

function mount(figure) {
  const truth = evaluateSeries(referenceSurface({ seed: SEED }).membrane, BINS, CORNER);
  const curvatureRange = VIEWS.gaussian.rangeOf(truth.gaussian.flat());
  const surface = scaledHeatmap("surface", VIEWS.surface, VIEWS.surface.rangeOf(truth.surface.flat()));
  const curvature = scaledHeatmap("gaussian", VIEWS.gaussian, curvatureRange);
  const error = scaledHeatmap("error", VIEWS.gaussian, curvatureRange);
  const summary = readout();

  const render = (border) => {
    const { bordered, gaussian } = curvatureWithBorder(truth.surface, border);
    const atEdges = asPercentage(relativeError(gaussian, truth.gaussian, isEdge));
    const elsewhere = asPercentage(relativeError(gaussian, truth.gaussian, (i, j) => !isEdge(i, j)));
    surface.draw(bordered, WIDEST_BORDER - border);
    surface.drawFrame(WIDEST_BORDER / (BINS + 2 * WIDEST_BORDER));
    surface.describe(`${BINS} by ${BINS} bins, border of ${border} bins`);
    curvature.draw(gaussian);
    curvature.describe("Gaussian curvature from numerical derivatives");
    error.draw(gaussian.map((column, i) => column.map((value, j) => value - truth.gaussian[i][j])));
    error.describe(`${atEdges} at the edges, ${elsewhere} in the rest`);
    summary.textContent = `Error in Gaussian curvature: ${atEdges} at the edges, ${elsewhere} in the rest of the map.`;
  };

  figure.prepend(
    controls([choice({ label: "Width of the border", options: BORDERS, value: 0, onChange: render })]),
    htmlElement("div", { className: "lab-panels" }, [surface, curvature, error].map(({ node }) => node)),
    summary,
  );
  render(0);
}

document.querySelectorAll('[data-lab="padding"]').forEach(mount);
