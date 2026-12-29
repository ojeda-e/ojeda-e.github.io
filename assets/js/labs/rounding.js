import { gaussian, seededRandom } from "../random.js";
import { svgElement } from "../svg.js";
import { action, choice, controls, readout, slider } from "./controls.js";

const DECISIONS = 231;
const WIDTH = 600;
const HEIGHT = 320;
const MARGIN = { top: 16, right: 12, bottom: 44, left: 48 };
const TERM_SIZE = 0.3;

const state = { seed: 1, precision: "bf16", terms: 256, spread: 3 };

const floats = new Float32Array(1);
const bits = new Uint32Array(floats.buffer);

function roundToBf16(value) {
  floats[0] = value;
  const isOdd = (bits[0] >>> 16) & 1;
  bits[0] = (bits[0] + 0x7fff + isOdd) & 0xffff0000;
  return floats[0];
}

const ROUNDING = { bf16: roundToBf16, fp32: Math.fround };

const sumInOrder = (terms, round) => terms.reduce((sum, term) => round(sum + round(term)), 0);

function sumInTwoBatches(terms, round) {
  const half = terms.length / 2;
  return round(sumInOrder(terms.slice(0, half), round) + sumInOrder(terms.slice(half), round));
}

const probability = (first, second) => 1 / (1 + Math.exp(second - first));

function makeDecision(random) {
  const first = Array.from({ length: state.terms }, () => TERM_SIZE * gaussian(random));
  const second = Array.from({ length: state.terms }, () => TERM_SIZE * gaussian(random));
  const gap = state.spread * gaussian(random);
  const sum = (terms) => terms.reduce((total, term) => total + term, 0);
  second[0] += sum(first) - sum(second) - gap;
  return { first, second };
}

function compare({ first, second }, round) {
  const before = probability(sumInTwoBatches(first, round), sumInTwoBatches(second, round));
  const after = probability(sumInOrder(first, round), sumInOrder(second, round));
  return {
    lead: 100 * Math.abs(2 * before - 1),
    shift: 100 * Math.abs(after - before),
    changed: before > 0.5 !== after > 0.5,
  };
}

const scaleX = (lead) => MARGIN.left + (lead / 100) * (WIDTH - MARGIN.left - MARGIN.right);

function scaleY(shift, limit) {
  return HEIGHT - MARGIN.bottom - (shift / limit) * (HEIGHT - MARGIN.top - MARGIN.bottom);
}

function label(text, attributes) {
  return svgElement("text", attributes, [text]);
}

function axes(limit) {
  const bottom = HEIGHT - MARGIN.bottom;
  return [
    svgElement("path", { class: "lab-axis", d: `M${MARGIN.left} ${MARGIN.top}V${bottom}H${WIDTH - MARGIN.right}` }),
    ...[0, 50, 100].map((lead) => label(String(lead), { x: scaleX(lead), y: bottom + 18, "text-anchor": lead === 100 ? "end" : "middle" })),
    ...[0, limit / 2, limit].map((shift) => label(String(shift), { x: MARGIN.left - 8, y: scaleY(shift, limit) + 4, "text-anchor": "end" })),
    label("Lead of the top option (percentage points)", { x: scaleX(50), y: HEIGHT - 6, "text-anchor": "middle" }),
    label("Shift", { x: MARGIN.left + 8, y: MARGIN.top + 8 }),
  ];
}

function drawResults(chart, results) {
  const largest = Math.max(...results.map(({ shift }) => shift));
  const limit = [2, 4, 10, 20, 50, 100].find((candidate) => largest <= candidate);
  const inDrawingOrder = results.toSorted((a, b) => a.changed - b.changed);
  chart.replaceChildren(
    ...axes(limit),
    ...inDrawingOrder.map(({ lead, shift, changed }) =>
      svgElement("circle", { class: changed ? "lab-dot-changed" : "lab-dot", cx: scaleX(lead), cy: scaleY(shift, limit), r: changed ? 7 : 4 })),
  );
}

function summarize(results) {
  const changed = results.filter((result) => result.changed);
  const widestLead = Math.max(...changed.map(({ lead }) => lead));
  const where = changed.length ? ` The widest lead that flipped was ${widestLead.toFixed(1)} points.` : "";
  return `${changed.length} of ${DECISIONS} decisions changed.${where}`;
}

function mount(figure) {
  const chart = svgElement("svg", { class: "lab-chart", viewBox: `0 0 ${WIDTH} ${HEIGHT}`, role: "img", "aria-label": "Probability shift of each decision against the lead of its top option" });
  const summary = readout();

  const render = () => {
    const random = seededRandom(`decisions ${state.seed}`);
    const results = Array.from({ length: DECISIONS }, () => compare(makeDecision(random), ROUNDING[state.precision]));
    drawResults(chart, results);
    summary.textContent = summarize(results);
  };

  const update = (key) => (value) => {
    state[key] = value;
    render();
  };

  figure.prepend(
    controls([
      choice({
        label: "Precision",
        options: [{ label: "BF16", value: "bf16" }, { label: "FP32", value: "fp32" }],
        value: state.precision,
        onChange: update("precision"),
      }),
      action({ label: "New decisions", onClick: () => update("seed")(state.seed + 1) }),
      slider({ label: "Numbers added per score", min: 32, max: 1024, step: 32, value: state.terms, onChange: update("terms") }),
      slider({ label: "How clear the answers are", min: 0.5, max: 6, step: 0.5, value: state.spread, format: (value) => value.toFixed(1), onChange: update("spread") }),
    ]),
    chart,
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="rounding"]').forEach(mount);
