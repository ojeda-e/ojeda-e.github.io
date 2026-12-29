import { svgElement } from "../svg.js";

export const label = (text, attributes) => svgElement("text", attributes, [text]);

export function plot({ width, height, margin, x, y }) {
  const right = width - margin.right;
  const bottom = height - margin.bottom;
  const scaleX = (value) => margin.left + ((value - x[0]) / (x[1] - x[0])) * (right - margin.left);
  const scaleY = (value) => bottom - ((value - y[0]) / (y[1] - y[0])) * (bottom - margin.top);

  const curve = (compute, [from, to] = x, points = 200) =>
    Array.from({ length: points + 1 }, (_, index) => {
      const value = from + (index / points) * (to - from);
      return `${index ? "L" : "M"}${scaleX(value).toFixed(1)} ${scaleY(compute(value)).toFixed(1)}`;
    }).join("");

  const chart = svgElement("svg", { class: "lab-chart", viewBox: `0 0 ${width} ${height}`, role: "img" });

  return { chart, scaleX, scaleY, curve, right, bottom };
}
