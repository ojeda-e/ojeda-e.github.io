import { svgElement } from "../svg.js";
import { asPercentage, relativeError } from "./accuracy.js";
import { choice, controls, htmlElement, readout } from "./controls.js";
import { CENTRE, CORNER, TRUTH_BINS, evaluateSeries, filteredNearestLipids, referenceSurface } from "./membrane.js";
import { scaledHeatmap } from "./scaled-heatmap.js";
import { VIEWS } from "./views.js";

const LIPID_COUNT = 500;
const BINS = 16;
const NYQUIST_LENGTH = 2;
const FILTERS = [
  { label: "No filter", value: NYQUIST_LENGTH },
  { label: "4 bins ('auto')", value: 4 },
  { label: "8 bins", value: 8 },
];

const WIDTH = 640;
const HEIGHT = 80;
const AMPLITUDE = 30;
const CURVE_STEPS = 320;

function waveDrawing() {
  const bin = WIDTH / BINS;
  const chart = svgElement("svg", { class: "lab-chart", viewBox: `0 0 ${WIDTH} ${HEIGHT}`, role: "img" });
  const caption = htmlElement("small");

  const show = (length) => {
    const heightAt = (position) => HEIGHT / 2 - AMPLITUDE * Math.cos((2 * Math.PI * (position - CENTRE)) / length);
    const bars = Array.from({ length: BINS }, (_, index) => {
      const top = heightAt(index + CENTRE);
      return svgElement("rect", { class: "lab-wave-bin", x: index * bin, y: top, width: bin, height: HEIGHT - top });
    });
    const points = Array.from({ length: CURVE_STEPS + 1 }, (_, index) => {
      const position = (index / CURVE_STEPS) * BINS;
      return `${position * bin},${heightAt(position)}`;
    });
    const description = length === NYQUIST_LENGTH
      ? `Shortest wave that the grid can describe: ${length} bins`
      : `Shortest wave that the filter keeps: ${length} bins`;
    chart.replaceChildren(...bars, svgElement("polyline", { class: "lab-wave", points: points.join(" ") }));
    chart.setAttribute("aria-label", description);
    caption.textContent = description;
  };

  return { node: htmlElement("div", { className: "lab-wave-drawing" }, [caption, chart]), show };
}

function mount(figure) {
  const { membrane, lipids } = referenceSurface({ lipidCount: LIPID_COUNT });
  const reference = evaluateSeries(membrane, TRUTH_BINS, CENTRE);
  const expected = evaluateSeries(membrane, BINS, CORNER);
  const wave = waveDrawing();
  const summary = readout();
  const panelFor = (title, name) => scaledHeatmap(title, VIEWS[name], VIEWS[name].rangeOf(reference[name].flat()));
  const surface = panelFor("surface", "surface");
  const mean = panelFor("mean", "mean");
  const trueMean = panelFor("true mean", "mean");

  const render = (length) => {
    const filtered = filteredNearestLipids(lipids, BINS, length === NYQUIST_LENGTH ? 0 : length);
    wave.show(length);
    const surfaceError = asPercentage(relativeError(filtered.surface, expected.surface));
    const meanError = asPercentage(relativeError(filtered.mean, expected.mean));
    surface.draw(filtered.surface);
    surface.describe(`error ${surfaceError}`);
    mean.draw(filtered.mean);
    mean.describe(`error ${meanError}`);
    summary.textContent = `Error: ${surfaceError} in the surface, ${meanError} in mean curvature.`;
  };

  figure.prepend(
    controls([choice({ label: "Shortest wave to keep", options: FILTERS, value: NYQUIST_LENGTH, onChange: render })]),
    wave.node,
    htmlElement("div", { className: "lab-panels" }, [surface, mean, trueMean].map(({ node }) => node)),
    summary,
  );
  trueMean.draw(reference.mean);
  trueMean.describe("mean curvature of the reference surface");
  render(NYQUIST_LENGTH);
}

document.querySelectorAll('[data-lab="filter"]').forEach(mount);
