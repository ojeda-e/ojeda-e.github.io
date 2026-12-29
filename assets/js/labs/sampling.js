import { controls, htmlElement, slider, toggle } from "./controls.js";
import { describeUndefined } from "./heatmap.js";
import { BOX, CENTRE, PROTEIN, TRUTH_BINS, binLipids, evaluateSeries, referenceSurface } from "./membrane.js";
import { scaledHeatmap } from "./scaled-heatmap.js";
import { statisticsTable, undefinedCountAndShare } from "./statistics.js";
import { VIEWS } from "./views.js";

function mount(figure) {
  const state = { lipidCount: 500, bins: 10, hasProtein: false };
  const truth = evaluateSeries(referenceSurface().membrane, TRUTH_BINS, CENTRE);
  const panels = Object.entries(VIEWS).map(([name, view]) => (
    { name, ...scaledHeatmap(name, view, view.rangeOf(truth[name].flat())) }
  ));
  const statistics = statisticsTable(panels.length, undefinedCountAndShare());

  const render = () => {
    const { lipids } = referenceSurface(state);
    const derived = binLipids(lipids, state.bins);
    panels.forEach(({ name, draw, drawPoints, drawCircle, describe }) => {
      draw(derived[name]);
      if (name === "surface") drawPoints(lipids, BOX);
      if (state.hasProtein) drawCircle(PROTEIN, BOX);
      describe(describeUndefined(derived[name]));
    });
    statistics.show(panels.map(({ name }) => derived[name]));
  };

  const update = (key) => (value) => {
    state[key] = value;
    render();
  };

  figure.prepend(
    controls([
      slider({ label: "Lipids", min: 100, max: 1000, step: 50, value: state.lipidCount, anchor: "lipids", onChange: update("lipidCount") }),
      slider({ label: "Bins per side", min: 6, max: 20, value: state.bins, onChange: update("bins") }),
      toggle({ label: "Embedded protein (circle)", value: state.hasProtein, anchor: "protein", onChange: update("hasProtein") }),
    ]),
    htmlElement("div", { className: "lab-panels" }, panels.map(({ node }) => node)),
    statistics.node,
  );
  render();
}

document.querySelectorAll('[data-lab="sampling"]').forEach(mount);
