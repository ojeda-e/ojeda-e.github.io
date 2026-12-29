import { seededRandom } from "../random.js";
import { svgElement } from "../svg.js";
import { controls, readout, slider } from "./controls.js";

const TOTAL = 1000;
const COLUMNS = 40;
const ROWS = TOTAL / COLUMNS;
const SPACING = 15;
const RADIUS = 4.6;
const MARGIN = 10;
const DATASET_ACTIVE = 136;

const state = { active: DATASET_ACTIVE };

const share = (count) => `${Number(((100 * count) / TOTAL).toFixed(1))}%`;

function shuffledPositions() {
  const random = seededRandom("imbalanced compounds");
  const order = Array.from({ length: TOTAL }, (_, index) => index);
  for (let index = TOTAL - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [order[index], order[swap]] = [order[swap], order[index]];
  }
  return order;
}

function buildGrid() {
  const dots = Array.from({ length: TOTAL }, (_, index) => svgElement("circle", {
    cx: MARGIN + (index % COLUMNS) * SPACING + SPACING / 2,
    cy: MARGIN + Math.floor(index / COLUMNS) * SPACING + SPACING / 2,
    r: RADIUS,
  }));
  const chart = svgElement("svg", {
    class: "lab-chart lab-dots",
    viewBox: `0 0 ${COLUMNS * SPACING + 2 * MARGIN} ${ROWS * SPACING + 2 * MARGIN}`,
    role: "img",
  }, dots);
  return { chart, dots };
}

function describe() {
  const inactive = TOTAL - state.active;
  return `A model that answers "inactive" every time is right ${inactive} times out of 1,000, which is ${share(inactive)} accuracy. It finds none of the ${state.active} active compounds.`;
}

function mount(figure) {
  const { chart, dots } = buildGrid();
  const order = shuffledPositions();
  const summary = readout();

  const render = () => {
    const isActive = new Array(TOTAL).fill(false);
    order.slice(0, state.active).forEach((position) => {
      isActive[position] = true;
    });
    dots.forEach((dot, index) => dot.setAttribute("class", isActive[index] ? "lab-dot-active" : "lab-dot-inactive"));
    summary.textContent = describe();
    chart.setAttribute("aria-label", `A thousand compounds, of which ${state.active} are active. ${summary.textContent}`);
  };

  figure.prepend(
    controls([
      slider({
        label: "Active compounds in 1,000",
        min: 10,
        max: 500,
        step: 1,
        value: state.active,
        format: (value) => `${value} (${share(value)})`,
        onChange: (value) => {
          state.active = value;
          render();
        },
      }),
    ]),
    chart,
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="imbalance"]').forEach(mount);
