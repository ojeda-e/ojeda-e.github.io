import { colorbar } from "./colorbar.js";
import { heatmap } from "./heatmap.js";

export function scaledHeatmap(title, view, range) {
  const map = heatmap(title);
  const scale = colorbar();
  scale.show(view, range);
  map.node.append(scale.node);
  return { ...map, draw: (grid, margin) => map.draw(grid, view.colormap, range, margin) };
}
