import { svgElement } from "../svg.js";
import { choice, controls, legendKey } from "./controls.js";

const WIDTH = 600;
const EDGE = 4;
const LINE_HEIGHT = 24;
const BAR_HEIGHT = 22;
const BAR_GAP = 4;
const ROW_GAP = 8;
const ERROR_CAP = 5;
const AXIS_HEIGHT = 54;
const FULL_PANEL = { left: 220, right: 560 };
const LEFT_PANEL = { left: 60, right: 302 };
const RIGHT_PANEL = { left: 412, right: 522 };

const text = (content, attributes) => svgElement("text", attributes, [content]);

const barsHeight = ({ bars }) => bars.length * (BAR_HEIGHT + BAR_GAP) - BAR_GAP;

function describeRow({ label, bars }, legend, cost) {
  const values = bars.map(({ text: value, color }) => {
    const entry = legend.find((candidate) => candidate.color === color);
    return entry ? `${entry.label} ${value}` : value;
  });
  const price = cost ? [`${cost.label} ${cost.bars[label].text}`] : [];
  return `${label}: ${[...values, ...price].join(", ")}`;
}

function drawError(value, error, middle, scale) {
  const [low, high] = [scale(value - error), scale(value + error)];
  const cap = (x) => `M${x} ${middle - ERROR_CAP}V${middle + ERROR_CAP}`;
  return svgElement("path", { d: `M${low} ${middle}H${high}${cap(low)}${cap(high)}`, stroke: "var(--fg)", "stroke-width": 1.5 });
}

function drawBar({ value, text: shown, color, error = 0 }, y, height, scale) {
  const middle = y + height / 2;
  return [
    svgElement("rect", { class: `data-${color}`, x: scale(0), y, width: scale(value) - scale(0), height }),
    ...(error ? [drawError(value, error, middle, scale)] : []),
    text(shown, { class: "lab-value", x: scale(value + error) + 8, y: middle + 6 }),
  ];
}

function drawAxes({ label, ticks, reference }, { left, right, scale, top, bottom }) {
  const vertical = (value, className) =>
    svgElement("path", { class: className, d: `M${scale(value)} ${top}V${bottom}` });
  return [
    text(label, { x: (left + right) / 2, y: bottom + 46, "text-anchor": "middle" }),
    ...ticks.map((tick) => vertical(tick, tick === 0 ? "lab-axis" : "lab-gridline")),
    ...ticks.map((tick) => text(tick.toLocaleString("en"), { x: scale(tick), y: bottom + 22, "text-anchor": tick === 0 ? "start" : "middle" })),
    ...(reference ? [
      vertical(reference.value, "lab-reference"),
      text(reference.label, { class: "lab-value", x: scale(reference.value), y: top - 7, "text-anchor": "middle" }),
    ] : []),
  ];
}

function drawChart(chart, { rows, values, cost }) {
  const top = EDGE + (values.reference ? LINE_HEIGHT : 0);
  const rowTop = (index) => rows.slice(0, index).reduce((total, row) => total + barsHeight(row) + 2 * ROW_GAP, top);
  const bottom = rowTop(rows.length);
  const place = ({ left, right }, largest) => ({ left, right, top, bottom, scale: (value) => left + (value / largest) * (right - left) });
  const main = place(cost ? LEFT_PANEL : FULL_PANEL, values.largest);
  const side = cost && place(RIGHT_PANEL, Math.max(...cost.ticks));
  const barTop = (row, index) => rowTop(row) + ROW_GAP + index * (BAR_HEIGHT + BAR_GAP);

  chart.setAttribute("viewBox", `0 0 ${WIDTH} ${bottom + AXIS_HEIGHT}`);
  chart.replaceChildren(
    ...drawAxes(values, main),
    ...(cost ? drawAxes(cost, side) : []),
    ...rows.flatMap((row, index) => [
      ...row.bars.flatMap((bar, position) => drawBar(bar, barTop(index, position), BAR_HEIGHT, main.scale)),
      text(row.label, { x: main.left - 8, y: barTop(index, 0) + barsHeight(row) / 2 + 6, "text-anchor": "end" }),
      ...(cost ? drawBar(cost.bars[row.label], barTop(index, 0), barsHeight(row), side.scale) : []),
    ]),
  );
}

async function mount(figure) {
  const { label: valuesLabel, ticks, reference, legend = [], views, cost } = await fetch(`/assets/data/${figure.dataset.source}.json`).then((response) => response.json());
  const largest = Math.max(...ticks, ...views.flatMap(({ rows }) => rows.flatMap(({ bars }) => bars.map(({ value }) => value))));
  const chart = svgElement("svg", { class: "lab-chart", role: "img" });

  const render = ({ label, rows }) => {
    chart.setAttribute("aria-label", `${label}, ${valuesLabel}. ${rows.map((row) => describeRow(row, legend, cost)).join(". ")}`);
    drawChart(chart, { rows, cost, values: { label: valuesLabel, ticks, reference, largest } });
  };

  figure.prepend(
    ...(views.length > 1 ? [controls([
      choice({
        label: "What to show",
        options: views.map((view) => ({ label: view.label, value: view })),
        value: views[0],
        onChange: render,
      }),
    ])] : []),
    ...(legend.length ? [legendKey(legend)] : []),
    chart,
  );
  render(views[0]);
}

document.querySelectorAll('[data-lab="evidence"]').forEach(mount);
