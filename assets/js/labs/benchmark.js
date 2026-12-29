import { svgElement, svgText } from "../svg.js";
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

const shown = (group) => (group === "all" ? TASKS : TASKS.filter((task) => task.group === group));
const scaleX = (value) => MARGIN.left + value * (WIDTH - MARGIN.left - MARGIN.right);
function bars(tasks) {
  return tasks.flatMap((task, index) => {
    const top = MARGIN.top + index * ROW;
    const row = (value, offset, className) => [
      svgElement("rect", { class: className, x: MARGIN.left, y: top + offset, width: Math.max(1, scaleX(value) - MARGIN.left), height: BAR }),
      svgText(value.toFixed(3), { class: "lab-value", x: scaleX(value) + 6, y: top + offset + BAR - 4 }),
    ];
    return [
      svgText(task.name, { x: MARGIN.left - 10, y: top + BAR + 4, "text-anchor": "end" }),
      svgText(task.metric, { x: MARGIN.left - 10, y: top + 2 * BAR + 8, "text-anchor": "end", class: "lab-metric-name" }),
      ...row(task.before, 0, "data-grey"),
      ...row(task.mole, BAR + 4, "data-sage"),
    ];
  });
}

function gapSpan(tasks) {
  const gaps = tasks.map((task) => Math.abs(task.mole - task.before)).sort((first, second) => first - second);
  const [smallest, largest] = [gaps[0].toFixed(3), gaps.at(-1).toFixed(3)];
  return smallest === largest ? smallest : `${smallest} to ${largest}`;
}

function describe(tasks) {
  const ahead = tasks.filter((task) => task.mole > task.before);
  if (ahead.length === tasks.length) return `MolE is ahead in all ${tasks.length}, by ${gapSpan(tasks)}.`;
  if (ahead.length === 0) return `MolE is behind in all ${tasks.length}, by ${gapSpan(tasks)}.`;
  return `MolE is ahead in ${ahead.length} of the ${tasks.length}, and behind in the other ${tasks.length - ahead.length}. The bars start at zero, which is where the size of these differences becomes clear.`;
}

function mount(figure) {
  let group = "all";
  const chart = svgElement("svg", { class: "lab-chart", role: "img" });
  const summary = readout();

  const render = () => {
    const tasks = shown(group);
    const height = MARGIN.top + tasks.length * ROW + MARGIN.bottom - 20;
    chart.setAttribute("viewBox", `0 0 ${WIDTH} ${height}`);
    chart.replaceChildren(
      ...TICKS.map((tick) => svgElement("path", { class: "lab-gridline", d: `M${scaleX(tick)} ${MARGIN.top - 8}V${height - MARGIN.bottom + 12}` })),
      ...TICKS.map((tick) => svgText(String(tick), { x: scaleX(tick), y: height - 8, "text-anchor": "middle" })),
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
        value: group,
        onChange: (value) => {
          group = value;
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
