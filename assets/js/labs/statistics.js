import { anchored, htmlElement } from "./controls.js";
import { countUndefined, undefinedLegend } from "./heatmap.js";
import { withExponents } from "./notation.js";

function asPercentage(grid) {
  const { missing, total } = countUndefined(grid);
  return `${Number(((100 * missing) / total).toFixed(1))}%`;
}

export const statistic = (label, format, anchor) => ({ heading: anchored(htmlElement("small", {}, withExponents(label)), anchor), format });

const undefinedStatistic = (label, format) => ({ heading: undefinedLegend(label), format });

export const undefinedShare = () => undefinedStatistic("Undefined bins (% of the map)", asPercentage);

export const undefinedCountAndShare = () => [
  undefinedStatistic("Undefined bins", (grid) => countUndefined(grid).missing),
  statistic("% of the map", asPercentage, "map-share"),
];

export function statisticsTable(columns, statistics) {
  const rows = statistics.map(({ heading, format }) => {
    const tiles = Array.from({ length: columns }, () => htmlElement("strong", { className: "lab-tile" }));
    return { heading, format, tiles };
  });
  const node = htmlElement("div", { className: "lab-panels lab-statistics" }, rows.flatMap(({ heading, tiles }) => [heading, ...tiles]));
  const show = (grids) => rows.forEach(({ format, tiles }) => tiles.forEach((tile, index) => {
    tile.textContent = format(grids[index]);
  }));
  return { node, show };
}
