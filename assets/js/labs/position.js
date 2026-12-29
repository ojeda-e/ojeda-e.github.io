import { svgElement, svgText } from "../svg.js";
import { controls, readout, slider } from "./controls.js";
import { plot } from "./plot.js";

const EMBEDDING_LENGTH = 16;
const DIMENSIONS = [0, 2, 4, 6];
const LAST_POSITION = 50;
const WAVE_HEIGHT = 84;
const WIDTH = 600;
const AXIS_HEIGHT = 56;
const HEIGHT = DIMENSIONS.length * WAVE_HEIGHT + AXIS_HEIGHT;
const START = 7;

const encode = (position, dimension) => Math.sin(position / 10000 ** (dimension / EMBEDDING_LENGTH));

const buildWaves = () => DIMENSIONS.map((dimension, index) => ({
  dimension,
  ...plot({
    width: WIDTH,
    height: HEIGHT,
    margin: { top: index * WAVE_HEIGHT + 32, right: 16, bottom: HEIGHT - (index + 1) * WAVE_HEIGHT, left: 16 },
    x: [0, LAST_POSITION],
    y: [-1, 1],
  }),
}));

function drawWave({ dimension, scaleY, curve, right }, scaleX, position) {
  const value = encode(position, dimension);
  return [
    svgText(`Dimension ${dimension}`, { class: "lab-value", x: scaleX(0), y: scaleY(1) - 10 }),
    svgText(value.toFixed(2), { class: "lab-value", x: right, y: scaleY(1) - 10, "text-anchor": "end" }),
    svgElement("path", { class: "lab-gridline", d: `M${scaleX(0)} ${scaleY(0)}H${right}` }),
    svgElement("path", { d: curve((at) => encode(at, dimension)), fill: "none", stroke: "var(--accent)", "stroke-width": 2.5 }),
    svgElement("circle", { class: "lab-dot-changed", cx: scaleX(position), cy: scaleY(value), r: 7 }),
  ];
}

function drawAxis(scaleX, position) {
  const bottom = DIMENSIONS.length * WAVE_HEIGHT;
  return [
    svgElement("path", { class: "lab-reference", d: `M${scaleX(position)} 32V${bottom + 6}` }),
    svgText("Position in the sequence", { x: WIDTH / 2, y: bottom + 40, "text-anchor": "middle" }),
    svgText("0", { x: scaleX(0), y: bottom + 40 }),
    svgText(String(LAST_POSITION), { x: scaleX(LAST_POSITION), y: bottom + 40, "text-anchor": "end" }),
  ];
}

function mount(figure) {
  const waves = buildWaves();
  const { chart, scaleX } = waves[0];
  const summary = readout();
  let position = START;

  const render = () => {
    const values = DIMENSIONS.map((dimension) => encode(position, dimension).toFixed(2)).join(", ");
    chart.replaceChildren(...drawAxis(scaleX, position), ...waves.flatMap((wave) => drawWave(wave, scaleX, position)));
    summary.textContent = `At position ${position}, these four dimensions are [${values}].`;
    chart.setAttribute("aria-label", `Four sine waves, each one slower than the previous. ${summary.textContent}`);
  };

  figure.prepend(
    controls([
      slider({
        label: "Position",
        min: 0,
        max: LAST_POSITION,
        value: position,
        onChange: (value) => {
          position = value;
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
