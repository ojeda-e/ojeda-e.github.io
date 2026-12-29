import { svgElement, svgText } from "../svg.js";
import { action, controls, htmlElement, readout, slider } from "./controls.js";
import { plot } from "./plot.js";

const START = 2;
const LEARNING_RATE = 0.1;
const DOMAIN = [-5, 3];
const TANGENT_REACH = 2;

const VIEW = {
  width: 600,
  height: 340,
  margin: { top: 40, right: 16, bottom: 64, left: 48 },
  x: DOMAIN,
  y: [-6, 18],
};

const loss = (weight) => weight ** 2 + 3 * weight;
const gradient = (weight) => 2 * weight + 3;

function drawAxes({ scaleX, scaleY, right, bottom }) {
  return [
    svgElement("path", { class: "lab-axis", d: `M${scaleX(DOMAIN[0])} ${scaleY(18)}V${bottom}H${right}` }),
    ...[-4, -2, 0, 2].map((tick) => svgText(String(tick), { x: scaleX(tick), y: bottom + 24, "text-anchor": "middle" })),
    ...[0, 6, 12, 18].map((tick) => svgText(String(tick), { x: scaleX(DOMAIN[0]) - 8, y: scaleY(tick) + 5, "text-anchor": "end" })),
    svgText("Weight (w)", { x: (scaleX(DOMAIN[0]) + right) / 2, y: bottom + 54, "text-anchor": "middle" }),
    svgText("Loss (y)", { x: scaleX(DOMAIN[0]), y: scaleY(18) - 18 }),
  ];
}

function drawChart(view, weight) {
  const { chart, scaleX, scaleY, curve } = view;
  const tangent = (at) => loss(weight) + gradient(weight) * (at - weight);
  chart.replaceChildren(
    ...drawAxes(view),
    svgElement("path", { d: curve(loss), fill: "none", stroke: "var(--accent)", "stroke-width": 3 }),
    svgElement("path", { class: "lab-reference", d: curve(tangent, [Math.max(weight - TANGENT_REACH, DOMAIN[0]), Math.min(weight + TANGENT_REACH, DOMAIN[1])], 1) }),
    svgElement("circle", { class: "lab-dot-changed", cx: scaleX(weight), cy: scaleY(loss(weight)), r: 8 }),
  );
}

function describe(weight) {
  const slope = gradient(weight);
  const start = `At w = ${weight.toFixed(2)}, the gradient is ${slope.toFixed(2)}.`;
  if (Math.abs(slope) < 0.05) {
    return `${start} We are almost at the minimum, and there is very little left to adjust.`;
  }
  return `${start} The next step ${slope > 0 ? "decreases" : "increases"} w to ${(weight - LEARNING_RATE * slope).toFixed(2)}.`;
}

function mount(figure) {
  const view = plot(VIEW);
  const summary = readout();
  let weight = START;

  const render = () => {
    drawChart(view, weight);
    summary.textContent = describe(weight);
    view.chart.setAttribute("aria-label", `The curve of the loss, y = w² + 3w, with its slope at one point. ${summary.textContent}`);
  };

  const weightSlider = slider({
    label: "Weight (w)",
    min: DOMAIN[0],
    max: DOMAIN[1],
    step: 0.01,
    value: weight,
    format: (value) => value.toFixed(2),
    onChange: (value) => {
      weight = value;
      render();
    },
  });

  const moveTo = (value) => {
    const input = weightSlider.querySelector("input");
    input.valueAsNumber = value;
    input.dispatchEvent(new Event("input"));
  };

  figure.prepend(
    controls([
      weightSlider,
      htmlElement("div", { className: "lab-actions" }, [
        action({ label: "Take a step", onClick: () => moveTo(weight - LEARNING_RATE * gradient(weight)) }),
        action({ label: `Back to w = ${START}`, onClick: () => moveTo(START) }),
      ]),
    ]),
    view.chart,
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="gradient"]').forEach(mount);
