import { htmlElement } from "./controls.js";
import { notationFor, withExponents, withTrueMinus } from "./notation.js";

const SAMPLES = 40;
const unitOf = ({ unit }) => unit;

const gradientOf = (colormap) => {
  const colors = Array.from({ length: SAMPLES + 1 }, (_, index) => colormap(index / SAMPLES));
  return `linear-gradient(to right, ${colors.join(", ")})`;
};

export function colorbar() {
  const strip = htmlElement("div", { className: "lab-colorbar-strip" });
  const [lowest, centre, highest] = Array.from({ length: 3 }, () => htmlElement("span"));
  const ticks = htmlElement("div", { className: "lab-colorbar-ticks" }, [lowest, centre, highest]);
  const node = htmlElement("div", { className: "lab-colorbar" }, [strip, ticks]);

  const showLabels = (colormap, { low, middle, high }) => {
    strip.style.background = gradientOf(colormap);
    lowest.textContent = low;
    centre.replaceChildren(...withExponents(middle));
    highest.textContent = high;
  };

  const show = (view, range, describe = unitOf) => {
    const { unit, digits, factor } = notationFor(view, range);
    const [low, high] = range.map((value) => withTrueMinus((value * factor).toFixed(digits)));
    showLabels(view.colormap, {
      low: view.isClipped ? `≤ ${low}` : low,
      middle: describe({ ...view, unit }),
      high: view.isClipped ? `≥ ${high}` : high,
    });
  };

  return { node, show, showLabels };
}
