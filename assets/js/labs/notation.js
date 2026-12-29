import { htmlElement } from "./controls.js";

const EXPONENT = /\^(−?\d+)/;

export const withTrueMinus = (text) => text.replace("-", "−");

export const quoted = (text) => `"${text}"`;

export function withExponents(text) {
  return text.split(EXPONENT).map((part, index) => (index % 2 ? htmlElement("sup", { textContent: part }) : part));
}

export function notationFor({ unit, digits }, range) {
  const exponent = Number(Math.max(...range.map(Math.abs)).toExponential(1).split("e")[1]);
  return exponent < 0
    ? { unit: `10^${withTrueMinus(String(exponent))} ${unit}`, digits: 1, factor: 10 ** -exponent }
    : { unit, digits, factor: 1 };
}
