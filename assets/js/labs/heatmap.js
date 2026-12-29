import { anchored, htmlElement } from "./controls.js";

const CANVAS_SIZE = 480;
const EMPTY = "#9a9a9a";

const isUndefined = (value) => value === null || Number.isNaN(value);

export function countUndefined(grid) {
  const cells = grid.flat();
  return { missing: cells.filter(isUndefined).length, total: cells.length };
}

export function describeUndefined(grid) {
  const { missing, total } = countUndefined(grid);
  return `${missing} of ${total} undefined`;
}

export function undefinedLegend(label = "undefined") {
  const swatch = htmlElement("span", { className: "lab-swatch" });
  swatch.style.background = EMPTY;
  return htmlElement("small", { className: "lab-legend" }, [swatch, label]);
}

export const symmetricRange = (limit) => [-limit, limit];

const mapTitle = (title) => anchored(htmlElement("strong", { className: "lab-map-title", textContent: title.replaceAll("_", "_\u200b") }), title);

function mapCanvas(label) {
  const canvas = htmlElement("canvas", { width: CANVAS_SIZE, height: CANVAS_SIZE });
  canvas.setAttribute("role", "img");
  const context = canvas.getContext("2d");

  const describe = (text) => canvas.setAttribute("aria-label", `${label}: ${text}`);

  const draw = (grid, colormap, [low, high], margin = 0) => {
    const cell = CANVAS_SIZE / (grid.length + 2 * margin);
    context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    grid.forEach((column, i) => column.forEach((value, j) => {
      context.fillStyle = isUndefined(value) ? EMPTY : colormap((value - low) / (high - low));
      context.fillRect(Math.floor((i + margin) * cell), Math.floor(CANVAS_SIZE - (j + margin + 1) * cell), Math.ceil(cell), Math.ceil(cell));
    }));
  };

  const drawPoints = (points, extent) => {
    context.fillStyle = "rgb(34 38 41 / 0.55)";
    points.forEach(({ x, y }) => {
      context.beginPath();
      context.arc((x / extent) * CANVAS_SIZE, CANVAS_SIZE - (y / extent) * CANVAS_SIZE, 4, 0, 2 * Math.PI);
      context.fill();
    });
  };

  const drawCircle = ({ x, y, radius }, extent) => {
    const scale = CANVAS_SIZE / extent;
    context.strokeStyle = "rgb(34 38 41)";
    context.lineWidth = 5;
    context.beginPath();
    context.arc(x * scale, CANVAS_SIZE - y * scale, radius * scale, 0, 2 * Math.PI);
    context.stroke();
  };

  const drawFrame = (inset) => {
    const corner = inset * CANVAS_SIZE;
    const side = CANVAS_SIZE - 2 * corner;
    context.strokeStyle = "rgb(34 38 41)";
    context.lineWidth = 5;
    context.strokeRect(corner, corner, side, side);
  };

  return { canvas, describe, draw, drawPoints, drawCircle, drawFrame };
}

export function heatmap(title) {
  const map = mapCanvas(title);
  return { ...map, node: htmlElement("div", { className: "lab-panel" }, [mapTitle(title), map.canvas]) };
}

export function captionedHeatmap(title) {
  const map = heatmap(title);
  const caption = htmlElement("small");
  const describe = (text) => {
    caption.textContent = text;
    map.describe(text);
  };
  map.node.append(caption);
  return { ...map, describe };
}
