import { svgElement } from "../svg.js";
import { choice, controls, htmlElement, readout } from "./controls.js";

const SETS = [
  { set: 1, reps: 12, weight: 20 },
  { set: 2, reps: 10, weight: 22.5 },
  { set: 3, reps: 8, weight: 25 },
  { set: 4, reps: 8, weight: 25 },
  { set: 5, reps: 6, weight: 27.5 },
];

const WEIGHTS = SETS.map(({ weight }) => weight);

const sum = (values) => values.reduce((total, value) => total + value, 0);
const mean = (values) => sum(values) / values.length;

function median(values) {
  const sorted = [...values].sort((first, second) => first - second);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const AGGREGATIONS = [
  { label: "Sum", value: "sum", apply: sum },
  { label: "Average", value: "average", apply: mean },
  { label: "Count", value: "count", apply: (values) => values.length },
  { label: "Count distinct", value: "distinct", apply: (values) => new Set(values).size },
  { label: "Min", value: "min", apply: (values) => Math.min(...values) },
  { label: "Max", value: "max", apply: (values) => Math.max(...values) },
  { label: "Median", value: "median", apply: median },
];

const WIDTH = 420;
const HEIGHT = 150;
const BASE = HEIGHT - 26;

const state = { aggregation: "sum" };

const chosen = () => AGGREGATIONS.find(({ value }) => value === state.aggregation);
const format = (value) => (Number.isInteger(value) ? String(value) : value.toFixed(1));

function buildTable() {
  const head = htmlElement("tr", {}, ["Set", "Reps", "Weight (kg)"].map((name) => htmlElement("th", { scope: "col", textContent: name })));
  const rows = SETS.map(({ set, reps, weight }) => htmlElement("tr", {}, [
    htmlElement("th", { scope: "row", textContent: String(set) }),
    htmlElement("td", { textContent: String(reps) }),
    htmlElement("td", { textContent: String(weight) }),
  ]));
  return htmlElement("table", { className: "lab-matrix lab-rows" }, [htmlElement("thead", {}, [head]), htmlElement("tbody", {}, rows)]);
}

function drawBar(chart, value) {
  const largest = Math.max(sum(WEIGHTS), 1);
  const width = Math.max(4, (value / largest) * (WIDTH - 150));
  chart.replaceChildren(
    svgElement("rect", { class: "data-sage", x: 0, y: BASE - 34, width, height: 34 }),
    svgElement("text", { class: "lab-value", x: width + 8, y: BASE - 10 }, [format(value)]),
    svgElement("text", { x: 0, y: BASE + 18 }, [`One bar, whatever the five rows say`]),
  );
}

function mount(figure) {
  const chart = svgElement("svg", { class: "lab-chart", viewBox: `0 0 ${WIDTH} ${HEIGHT}`, role: "img" });
  const summary = readout();

  const render = () => {
    const { label, apply } = chosen();
    const value = apply(WEIGHTS);
    drawBar(chart, value);
    summary.textContent = `${label} of the weight column gives ${format(value)}. There is no option for "no aggregation", which is why a chart of raw values needs the trick of a calculated field, Weight + 0.`;
    chart.setAttribute("aria-label", `A single bar for the ${label.toLowerCase()} of the five weights, ${format(value)}.`);
  };

  figure.prepend(
    controls([
      choice({
        label: "Aggregation",
        options: AGGREGATIONS.map(({ label, value }) => ({ label, value })),
        value: state.aggregation,
        onChange: (value) => {
          state.aggregation = value;
          render();
        },
      }),
    ]),
    htmlElement("div", { className: "lab-aggregation" }, [buildTable(), chart]),
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="aggregation"]').forEach(mount);
