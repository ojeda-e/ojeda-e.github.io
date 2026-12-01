import { svgElement } from "../svg.js";

const DIRECTIONS = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const HALF_SIZE = 40;
const LINE_LENGTH = 26;
const LABEL_DISTANCE = 34;
const SHORTEST_VISIBLE = 0.35;

function project([x, y, z], { azimuth, elevation }) {
  const along = x * Math.sin(azimuth) + y * Math.cos(azimuth);
  return [
    x * Math.cos(azimuth) - y * Math.sin(azimuth),
    -(z * Math.cos(elevation) + along * Math.sin(elevation)),
  ];
}

export function axes() {
  const arms = Object.entries(DIRECTIONS).map(([name, direction]) => {
    const line = svgElement("line", { x1: 0, y1: 0 });
    const label = svgElement("text", {}, [name]);
    return { direction, line, label, node: svgElement("g", {}, [line, label]) };
  });
  const node = svgElement("svg", {
    class: "lab-axes",
    viewBox: `${-HALF_SIZE} ${-HALF_SIZE} ${2 * HALF_SIZE} ${2 * HALF_SIZE}`,
    "aria-hidden": "true",
  }, arms.map((arm) => arm.node));

  const show = (view) => arms.forEach(({ direction, line, label, node: arm }) => {
    const [x, y] = project(direction, view);
    const length = Math.hypot(x, y);
    line.setAttribute("x2", x * LINE_LENGTH);
    line.setAttribute("y2", y * LINE_LENGTH);
    label.setAttribute("x", x * LABEL_DISTANCE);
    label.setAttribute("y", y * LABEL_DISTANCE);
    arm.setAttribute("opacity", Math.min(length / SHORTEST_VISIBLE, 1));
  });

  return { node, show };
}
