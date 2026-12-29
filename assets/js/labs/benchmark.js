import { svgElement } from "../svg.js";
import { choice, controls, legendKey, readout } from "./controls.js";

const TASKS = [
  { name: "Half-life", group: "excretion", metric: "Spearman", before: 0.547, mole: 0.578 },
  { name: "Clearance (microsome)", group: "excretion", metric: "Spearman", before: 0.625, mole: 0.632 },
  { name: "hERG", group: "toxicity", metric: "AUROC", before: 0.874, mole: 0.835 },
  { name: "Liver injury", group: "toxicity", metric: "AUROC", before: 0.925, mole: 0.852 },
];

const GROUPS = [
  { label: "All four", value: "all" },
  { label: "Excretion", value: "excretion" },
  { label: "Toxicity", value: "toxicity" },
];

const WIDTH = 600;
const MARGIN = { top: 28, right: 58, bottom: 34, left: 160 };
const ROW = 58;
const BAR = 18;
const TICKS = [0, 0.25, 0.5, 0.75, 1];

const state = { group: "all" };

const shown = () => (state.group === "all" ? TASKS : TASKS.filter((task) => task.group === state.group));
const scaleX = (value) => MARGIN.left + value * (WIDTH - MARGIN.left - MARGIN.right);
const text = (content, attributes) => svgElement("text", attributes, [content]);

function bars(tasks) {
  return tasks.flatMap((task, index) => {
    const top = MARGIN.top + index * ROW;
    const row = (value, offset, className) => [
      svgElement("rect", { class: className, x: MARGIN.left, y: top + offset, width: Math.max(1, scaleX(value) - MARGIN.left), height: BAR }),
      text(value.toFixed(3), { class: "lab-value", x: scaleX(value) + 6, y: top + offset + BAR - 4 }),
    ];
    return [
      text(task.name, { x: MARGIN.left - 10, y: top + BAR + 4, "text-anchor": "end" }),
      text(task.metric, { x: MARGIN.left - 10, y: top + 2 * BAR + 8, "text-anchor": "end", class: "lab-metric-name" }),
      ...row(task.before, 0, "data-grey"),
      ...row(task.mole, BAR + 4, "data-sage"),
    ];
  });
}

function describe(tasks) {
  const ahead = tasks.filter((task) => task.mole > task.before);
  if (ahead.length === tasks.length) return `MolE is ahead in all ${tasks.length}, by 0.007 to 0.031.`;
  if (ahead.length === 0) return `MolE is behind in all ${tasks.length}, by 0.039 to 0.073.`;
  return `MolE is ahead in ${ahead.length} of the ${tasks.length}, and behind in the other ${tasks.length - ahead.length}. The bars start at zero, which is where the size of these differences becomes clear.`;
}

function mount(figure) {
  const chart = svgElement("svg", { class: "lab-chart", role: "img" });
  const summary = readout();

  const render = () => {
    const tasks = shown();
    const height = MARGIN.top + tasks.length * ROW + MARGIN.bottom - 20;
    chart.setAttribute("viewBox", `0 0 ${WIDTH} ${height}`);
    chart.replaceChildren(
      ...TICKS.map((tick) => svgElement("path", { class: "lab-gridline", d: `M${scaleX(tick)} ${MARGIN.top - 8}V${height - MARGIN.bottom + 12}` })),
      ...TICKS.map((tick) => text(String(tick), { x: scaleX(tick), y: height - 8, "text-anchor": "middle" })),
      ...bars(tasks),
    );
    summary.textContent = describe(tasks);
    chart.setAttribute("aria-label", `Best published score against MolE for ${tasks.length} tasks. ${tasks.map((task) => `${task.name}, ${task.metric}, ${task.before} against ${task.mole}`).join(". ")}.`);
  };

  figure.prepend(
    controls([
      choice({
        label: "Tasks",
        options: GROUPS,
        value: state.group,
        onChange: (group) => {
          state.group = group;
          render();
        },
      }),
    ]),
    chart,
    legendKey([{ label: "Best published score", color: "grey" }, { label: "MolE", color: "sage" }]),
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="benchmark"]').forEach(mount);
