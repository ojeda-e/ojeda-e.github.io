import { svgElement } from "../svg.js";
import { controls, readout, slider } from "./controls.js";

const WIDTH = 600;
const HEIGHT = 360;
const MARGIN = { top: 44, right: 16, bottom: 76, left: 56 };
const LARGEST_SPEEDUP = 100;
const CURVE_POINTS = 200;
const X_TICKS = [1, 25, 50, 75, 100];

const state = { share: 80, speedup: 10 };

const overallSpeedup = (share, speedup) => 1 / (1 - share + share / speedup);
const limitOf = (share) => 1 / (1 - share);
const times = (value) => `${value.toFixed(1)}×`;

const text = (content, attributes) => svgElement("text", attributes, [content]);

const scaleX = (speedup) => MARGIN.left + ((speedup - 1) / (LARGEST_SPEEDUP - 1)) * (WIDTH - MARGIN.left - MARGIN.right);

const TICK_COUNT_BY_LEADING_DIGIT = { 1: 5, 2: 4, 5: 5 };

function niceCeiling(value) {
  const power = 10 ** Math.floor(Math.log10(value));
  const leading = [1, 2, 5, 10].find((factor) => factor * power >= value);
  return leading === 10 ? { top: 10 * power, leading: 1 } : { top: leading * power, leading };
}

function yAxis(limit) {
  const { top, leading } = niceCeiling(Math.max(2, limit * 1.15));
  const count = TICK_COUNT_BY_LEADING_DIGIT[leading];
  const scale = (value) => HEIGHT - MARGIN.bottom - (value / top) * (HEIGHT - MARGIN.top - MARGIN.bottom);
  const ticks = Array.from({ length: count + 1 }, (_, index) => (index * top) / count);
  return { scale, ticks };
}

function drawAxes(y) {
  const bottom = HEIGHT - MARGIN.bottom;
  const right = WIDTH - MARGIN.right;
  const tickLabel = (value) => (Number.isInteger(value) ? String(value) : value.toFixed(1));
  return [
    ...y.ticks.slice(1).map((tick) => svgElement("path", { class: "lab-gridline", d: `M${MARGIN.left} ${y.scale(tick)}H${right}` })),
    svgElement("path", { class: "lab-axis", d: `M${MARGIN.left} ${MARGIN.top}V${bottom}H${right}` }),
    ...X_TICKS.map((tick) => text(String(tick), { x: scaleX(tick), y: bottom + 26, "text-anchor": "middle" })),
    ...y.ticks.map((tick) => text(tickLabel(tick), { x: MARGIN.left - 8, y: y.scale(tick) + 5, "text-anchor": "end" })),
    text("Speedup of the optimized part (s)", { x: (MARGIN.left + right) / 2, y: HEIGHT - 10, "text-anchor": "middle" }),
    text("Overall speedup", { x: MARGIN.left, y: MARGIN.top - 22 }),
  ];
}

function drawChart(chart) {
  const share = state.share / 100;
  const limit = limitOf(share);
  const y = yAxis(limit);
  const curve = Array.from({ length: CURVE_POINTS + 1 }, (_, index) => {
    const speedup = 1 + (index / CURVE_POINTS) * (LARGEST_SPEEDUP - 1);
    return `${index ? "L" : "M"}${scaleX(speedup).toFixed(1)} ${y.scale(overallSpeedup(share, speedup)).toFixed(1)}`;
  }).join("");
  const current = overallSpeedup(share, state.speedup);
  const right = WIDTH - MARGIN.right;
  chart.replaceChildren(
    ...drawAxes(y),
    svgElement("path", { class: "lab-reference", d: `M${MARGIN.left} ${y.scale(limit)}H${right}` }),
    text(`Limit ${times(limit)}`, { class: "lab-value", x: right, y: y.scale(limit) - 10, "text-anchor": "end" }),
    svgElement("path", { d: curve, fill: "none", stroke: "var(--accent)", "stroke-width": 3 }),
    svgElement("circle", { class: "lab-dot-changed", cx: scaleX(state.speedup), cy: y.scale(current), r: 7 }),
  );
}

function describe() {
  const share = state.share / 100;
  return `Making ${state.share}% of the program ${state.speedup}× faster makes the whole program ${times(overallSpeedup(share, state.speedup))} faster. The limit is ${times(limitOf(share))}.`;
}

function mount(figure) {
  const chart = svgElement("svg", { class: "lab-chart", viewBox: `0 0 ${WIDTH} ${HEIGHT}`, role: "img" });
  const summary = readout();

  const render = () => {
    drawChart(chart);
    summary.textContent = describe();
    chart.setAttribute("aria-label", `Overall speedup against the speedup of the optimized part. ${summary.textContent}`);
  };

  const update = (key) => (value) => {
    state[key] = value;
    render();
  };

  figure.prepend(
    controls([
      slider({ label: "Optimized part (p)", min: 5, max: 99, step: 1, value: state.share, format: (value) => `${value}%`, onChange: update("share") }),
      slider({ label: "Speedup of that part (s)", min: 1, max: LARGEST_SPEEDUP, step: 1, value: state.speedup, format: (value) => `${value}×`, onChange: update("speedup") }),
    ]),
    chart,
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="amdahl"]').forEach(mount);
