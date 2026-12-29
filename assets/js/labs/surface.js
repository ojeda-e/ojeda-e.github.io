import { describeError } from "./accuracy.js";
import { colorbar } from "./colorbar.js";
import { action, choice, controls, htmlElement, slider, toggle } from "./controls.js";
import { captionedHeatmap, undefinedLegend } from "./heatmap.js";
import {
  BOX, CENTRE, CORNER, PROTEIN, TRUTH_BINS, binLipids, evaluateSeries, fitFourier, nearestLipids, referenceSurface,
} from "./membrane.js";
import { VIEWS, axisLabel } from "./views.js";

const DEFAULT_MODES = 2;
const METHODS = [
  { title: "binning", offset: CENTRE, derive: binLipids },
  { title: "binning_nearest", offset: CORNER, derive: nearestLipids },
  { title: "fourier", offset: CENTRE, derive: (lipids, bins) => evaluateSeries(fitFourier(lipids, DEFAULT_MODES), bins, CENTRE) },
];

function mount(figure) {
  const state = { seed: 1, lipidCount: 500, bins: 12, hasProtein: false, view: "surface" };
  const truthPanel = captionedHeatmap("reference");
  const methodPanels = METHODS.map((method) => ({ ...method, ...captionedHeatmap(method.title) }));
  const scale = colorbar();
  let cache = { seed: null, series: new Map() };

  const seriesFor = (membrane, bins, offset) => {
    if (cache.seed !== state.seed) cache = { seed: state.seed, series: new Map() };
    const key = `${bins} ${offset}`;
    if (!cache.series.has(key)) cache.series.set(key, evaluateSeries(membrane, bins, offset));
    return cache.series.get(key);
  };

  const render = () => {
    const { membrane, lipids } = referenceSurface(state);
    const truth = seriesFor(membrane, TRUTH_BINS, CENTRE)[state.view];
    const view = VIEWS[state.view];
    const range = view.rangeOf(truth.flat());
    scale.show(view, range, axisLabel);
    truthPanel.draw(truth, view.colormap, range);
    truthPanel.drawPoints(lipids, BOX);
    methodPanels.forEach(({ derive, offset, draw, describe }) => {
      const derived = derive(lipids, state.bins)[state.view];
      draw(derived, view.colormap, range);
      describe(describeError(derived, seriesFor(membrane, state.bins, offset)[state.view]));
    });
    if (state.hasProtein) [truthPanel, ...methodPanels].forEach(({ drawCircle }) => drawCircle(PROTEIN, BOX));
  };

  const update = (key) => (value) => {
    state[key] = value;
    render();
  };

  figure.prepend(
    controls([
      slider({ label: "Lipids", min: 100, max: 1000, step: 50, value: state.lipidCount, onChange: update("lipidCount") }),
      slider({ label: "Bins per side", min: 6, max: 20, value: state.bins, onChange: update("bins") }),
      htmlElement("div", { className: "lab-options" }, [
        toggle({ label: "Embedded protein (circle)", value: state.hasProtein, onChange: update("hasProtein") }),
        undefinedLegend("Undefined bins"),
      ]),
      htmlElement("div", { className: "lab-options" }, [
        choice({
          label: "What to show",
          options: Object.entries(VIEWS).map(([value, { label }]) => ({ label, value })),
          value: state.view,
          onChange: update("view"),
        }),
        action({ label: "New surface", onClick: () => update("seed")(state.seed + 1) }),
      ]),
    ]),
    htmlElement("div", { className: "lab-panels lab-comparison" }, [truthPanel, ...methodPanels].map(({ node }) => node)),
    scale.node,
  );
  truthPanel.describe("exact values");
  render();
}

document.querySelectorAll('[data-lab="surface"]').forEach(mount);
