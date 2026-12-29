import { colorbar } from "./colorbar.js";
import { choice, controls, htmlElement } from "./controls.js";
import { describeUndefined, heatmap, symmetricRange } from "./heatmap.js";
import { notationFor } from "./notation.js";
import { statistic, statisticsTable, undefinedShare } from "./statistics.js";
import { VIEWS, axisLabel } from "./views.js";

const CLIPPED_MEAN = { ...VIEWS.mean, isClipped: true };

function strongestCurvature(range) {
  const { unit, digits, factor } = notationFor(CLIPPED_MEAN, range);
  return statistic(`Strongest curvature (${unit})`, (grid) => (factor * Math.max(...grid.flat().map(Math.abs))).toFixed(digits), "strongest-curvature");
}

async function mount(figure) {
  const { limit, methods, grids } = await fetch(`/assets/data/${figure.dataset.source}.json`).then((response) => response.json());
  const panels = methods.map((method) => ({ method, ...heatmap(method) }));
  const range = symmetricRange(limit);
  const statistics = statisticsTable(methods.length, [
    undefinedShare(),
    strongestCurvature(range),
  ]);
  const scale = colorbar();
  scale.show(CLIPPED_MEAN, range, axisLabel);
  const sizes = Object.keys(grids);
  const notes = [...figure.querySelectorAll("[data-grid]")];
  const commentary = htmlElement("div", { className: "lab-notes" }, notes);
  commentary.setAttribute("aria-live", "polite");

  const render = (size) => {
    panels.forEach(({ method, draw, describe }) => {
      const grid = grids[size][method];
      draw(grid, CLIPPED_MEAN.colormap, range);
      describe(describeUndefined(grid));
    });
    statistics.show(methods.map((method) => grids[size][method]));
    notes.forEach((note) => note.classList.toggle("is-current", note.dataset.grid === size));
  };

  figure.prepend(
    controls([
      choice({
        label: "Grid size",
        options: sizes.map((size) => ({ label: `${size} × ${size}`, value: size })),
        value: sizes[0],
        onChange: render,
      }),
    ]),
    commentary,
    htmlElement("div", { className: "lab-panels" }, panels.map(({ node }) => node)),
    scale.node,
    statistics.node,
  );
  render(sizes[0]);
}

document.querySelectorAll('[data-lab="maps"]').forEach(mount);
