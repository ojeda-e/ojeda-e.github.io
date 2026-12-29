import { svgElement } from "../svg.js";
import { controls, readout, slider } from "./controls.js";
import { label, plot } from "./plot.js";

const EMBEDDING_LENGTH = 16;
const DIMENSIONS = [0, 2, 4, 6];
const LAST_POSITION = 50;
const WAVE_HEIGHT = 84;
const WIDTH = 600;
const AXIS_HEIGHT = 56;
const HEIGHT = DIMENSIONS.length * WAVE_HEIGHT + AXIS_HEIGHT;

const state = { position: 7 };

const encode = (position, dimension) => Math.sin(position / 10000 ** (dimension / EMBEDDING_LENGTH));

const waves = DIMENSIONS.map((dimension, index) => ({
  dimension,
  ...plot({
    width: WIDTH,
    height: HEIGHT,
    margin: { top: index * WAVE_HEIGHT + 32, right: 16, bottom: HEIGHT - (index + 1) * WAVE_HEIGHT, left: 16 },
    x: [0, LAST_POSITION],
    y: [-1, 1],
  }),
}));

const { chart, scaleX } = waves[0];

function drawWave({ dimension, scaleY, curve, right }) {
  const value = encode(state.position, dimension);
  return [
    label(`Dimension ${dimension}`, { class: "lab-value", x: scaleX(0), y: scaleY(1) - 10 }),
    label(value.toFixed(2), { class: "lab-value", x: right, y: scaleY(1) - 10, "text-anchor": "end" }),
    svgElement("path", { class: "lab-gridline", d: `M${scaleX(0)} ${scaleY(0)}H${right}` }),
    svgElement("path", { d: curve((position) => encode(position, dimension)), fill: "none", stroke: "var(--accent)", "stroke-width": 2.5 }),
    svgElement("circle", { class: "lab-dot-changed", cx: scaleX(state.position), cy: scaleY(value), r: 7 }),
  ];
}

function drawAxis() {
  const bottom = DIMENSIONS.length * WAVE_HEIGHT;
  return [
    svgElement("path", { class: "lab-reference", d: `M${scaleX(state.position)} 32V${bottom + 6}` }),
    label("Position in the sequence", { x: WIDTH / 2, y: bottom + 40, "text-anchor": "middle" }),
    label("0", { x: scaleX(0), y: bottom + 40 }),
    label(String(LAST_POSITION), { x: scaleX(LAST_POSITION), y: bottom + 40, "text-anchor": "end" }),
  ];
}

function mount(figure) {
  const summary = readout();

  const render = () => {
    const values = DIMENSIONS.map((dimension) => encode(state.position, dimension).toFixed(2)).join(", ");
    chart.replaceChildren(...drawAxis(), ...waves.flatMap(drawWave));
    summary.textContent = `At position ${state.position}, these four dimensions are [${values}].`;
    chart.setAttribute("aria-label", `Four sine waves, each one slower than the previous. ${summary.textContent}`);
  };

  figure.prepend(
    controls([
      slider({
        label: "Position",
        min: 0,
        max: LAST_POSITION,
        value: state.position,
        onChange: (position) => {
          state.position = position;
          render();
        },
      }),
    ]),
    chart,
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="position"]').forEach(mount);
