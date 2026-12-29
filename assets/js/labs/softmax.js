import { gaussian, seededRandom } from "../random.js";
import { svgElement, svgText } from "../svg.js";
import { controls, readout, slider, toggle } from "./controls.js";
import { plot } from "./plot.js";

const PAIRS = 60;
const LARGEST_POWER = 9;
const LIMIT = 12;
const SMALLEST_GRADIENT = 0.01;

const VIEW = {
  width: 600,
  height: 330,
  margin: { top: 44, right: 16, bottom: 72, left: 52 },
  x: [-LIMIT, LIMIT],
  y: [0, 1],
};

const weightOf = (difference) => 1 / (1 + Math.exp(-difference));
const gradientAt = (difference) => weightOf(difference) * (1 - weightOf(difference));
const isSaturated = (difference) => gradientAt(difference) < SMALLEST_GRADIENT;
const clamp = (value) => Math.min(Math.max(value, -LIMIT), LIMIT);

function saturationStart() {
  const root = Math.sqrt(1 - 4 * SMALLEST_GRADIENT);
  return Math.log((1 + root) / (1 - root));
}

function scoreDifferences(dimension) {
  const random = seededRandom("queries and keys");
  return Array.from({ length: PAIRS }, () =>
    Array.from({ length: dimension }, () => gaussian(random) * (gaussian(random) - gaussian(random)))
      .reduce((total, term) => total + term, 0));
}

function drawBackground({ scaleX, scaleY, curve, right, bottom }) {
  const start = saturationStart();
  const top = scaleY(1);
  const area = (from, to) => svgElement("rect", { class: "lab-shade", x: scaleX(from), y: top, width: scaleX(to) - scaleX(from), height: bottom - top });
  return [
    area(-LIMIT, -start),
    area(start, LIMIT),
    svgElement("path", { class: "lab-axis", d: `M${scaleX(-LIMIT)} ${top}V${bottom}H${right}` }),
    ...[-10, -5, 0, 5, 10].map((tick) => svgText(String(tick), { x: scaleX(tick), y: bottom + 24, "text-anchor": "middle" })),
    ...[0, 0.5, 1].map((tick) => svgText(String(tick), { x: scaleX(-LIMIT) - 8, y: scaleY(tick) + 5, "text-anchor": "end" })),
    svgText("Score of token 1 minus score of token 2", { x: scaleX(0), y: bottom + 58, "text-anchor": "middle" }),
    svgText("Attention weight of token 1", { x: scaleX(-LIMIT), y: top - 20 }),
    svgElement("path", { d: curve(weightOf), fill: "none", stroke: "var(--accent)", "stroke-width": 3 }),
  ];
}

function describe(dimension, saturated, isScaled) {
  const share = Math.round((100 * saturated) / PAIRS);
  const scaling = isScaled ? "with scaling" : "without scaling";
  return `With ${dimension} ${dimension === 1 ? "dimension" : "dimensions"} and ${scaling}, ${share}% of the points are in the flat areas, where there is almost no gradient.`;
}

function mount(figure) {
  const view = plot(VIEW);
  const state = { power: 2, isScaled: false };
  const summary = readout();

  const render = () => {
    const dimension = 2 ** state.power;
    const divisor = state.isScaled ? Math.sqrt(dimension) : 1;
    const differences = scoreDifferences(dimension).map((difference) => difference / divisor);
    view.chart.replaceChildren(
      ...drawBackground(view),
      ...differences.map((difference) => svgElement("circle", {
        class: isSaturated(difference) ? "lab-dot-changed" : "lab-dot",
        cx: view.scaleX(clamp(difference)),
        cy: view.scaleY(weightOf(difference)),
        r: 6,
      })),
    );
    summary.textContent = describe(dimension, differences.filter(isSaturated).length, state.isScaled);
    view.chart.setAttribute("aria-label", `Attention weight against the difference between two scores, an S-shaped curve. ${summary.textContent}`);
  };

  const update = (key) => (value) => {
    state[key] = value;
    render();
  };

  figure.prepend(
    controls([
      slider({ label: "Length of the vectors (dₖ)", min: 0, max: LARGEST_POWER, value: state.power, format: (power) => String(2 ** power), onChange: update("power") }),
      toggle({ label: "Divide by √dₖ", value: state.isScaled, onChange: update("isScaled") }),
    ]),
    view.chart,
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="softmax"]').forEach(mount);
