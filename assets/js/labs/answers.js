import { svgElement } from "../svg.js";
import { choice, controls, legendKey } from "./controls.js";

const COLUMNS = 21;
const SPACING = 13.4;
const DOT_RADIUS = 4.4;
const RING_RADIUS = 6.7;
const RING_GAP_RADIUS = 5.1;
const RINGED_DOT_RADIUS = 3.7;
const UNCHANGED_OPACITY = { right: 0.55, wrong: 0.35 };
const TITLE_HEIGHT = 36;
const GRID_WIDTH = COLUMNS * SPACING;
const GRID_GAP = 36;

const LEGEND = [
  { label: "Right", color: "sage" },
  { label: "Wrong", color: "grey" },
  { label: "Changes with the optimization", color: "plum" },
];

const BUILDS = [{ label: "Original build", value: "before" }, { label: "Optimized build", value: "after" }];

const repeated = (count, answer) => Array.from({ length: count }, () => answer);

const answersOf = ({ alwaysRight, becameWrong, becameRight, alwaysWrong }) => [
  ...repeated(alwaysRight, { before: true, after: true }),
  ...repeated(becameWrong, { before: true, after: false }),
  ...repeated(becameRight, { before: false, after: true }),
  ...repeated(alwaysWrong, { before: false, after: false }),
];

function summarize({ label, answers }, build) {
  const right = answers.filter((answer) => answer[build]).length;
  return `${label}: ${right} right (${((100 * right) / answers.length).toFixed(2)}%)`;
}

function drawAnswer(answer, index, left, build) {
  const position = {
    cx: left + (index % COLUMNS + 0.5) * SPACING,
    cy: TITLE_HEIGHT + (Math.floor(index / COLUMNS) + 0.5) * SPACING,
  };
  const isRight = answer[build];
  const className = isRight ? "data-sage" : "data-grey";
  if (answer.before === answer.after) {
    return [svgElement("circle", { ...position, r: DOT_RADIUS, class: className, "fill-opacity": isRight ? UNCHANGED_OPACITY.right : UNCHANGED_OPACITY.wrong })];
  }
  return [
    svgElement("circle", { ...position, r: RING_RADIUS, class: "data-plum" }),
    svgElement("circle", { ...position, r: RING_GAP_RADIUS, fill: "var(--bg-raised)" }),
    svgElement("circle", { ...position, r: RINGED_DOT_RADIUS, class: className }),
  ];
}

function drawMachine(machine, index, build) {
  const left = index * (GRID_WIDTH + GRID_GAP);
  return [
    svgElement("text", { class: "lab-value", x: left + 2, y: 20 }, [summarize(machine, build)]),
    ...machine.answers.flatMap((answer, position) => drawAnswer(answer, position, left, build)),
  ];
}

async function mount(figure) {
  const data = await fetch(`/assets/data/${figure.dataset.source}.json`).then((response) => response.json());
  const machines = data.machines.map((machine) => ({ label: machine.label, answers: answersOf(machine) }));
  const width = machines.length * (GRID_WIDTH + GRID_GAP) - GRID_GAP;
  const rows = Math.max(...machines.map(({ answers }) => Math.ceil(answers.length / COLUMNS)));
  const chart = svgElement("svg", { class: "lab-chart", viewBox: `0 0 ${width} ${TITLE_HEIGHT + rows * SPACING}`, role: "img" });

  const render = (build) => {
    chart.setAttribute("aria-label", machines.map((machine) => summarize(machine, build)).join(". "));
    chart.replaceChildren(...machines.flatMap((machine, index) => drawMachine(machine, index, build)));
  };

  figure.prepend(
    controls([choice({ label: "Build", options: BUILDS, value: BUILDS[0].value, onChange: render })]),
    chart,
    legendKey(LEGEND),
  );
  render(BUILDS[0].value);
}

document.querySelectorAll('[data-lab="answers"]').forEach(mount);
