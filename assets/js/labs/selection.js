import { axes } from "./axes.js";
import { codeSteps } from "./code-steps.js";
import { colorbar } from "./colorbar.js";
import { action, choice, htmlElement, toggle } from "./controls.js";
import { createRenderer } from "./molecules.js";
import { onRotate } from "./rotation.js";
import { VIEWS, axisLabel } from "./views.js";

const DEFAULT_VIEW = { azimuth: 0.6, elevation: 0.34 };
const HIGHEST_ELEVATION = Math.PI / 2;
const BILAYER = { across: 176, up: 32, middle: 0, aspect: 2 };
const UPPER_LEAFLET = { across: 176, up: 12, middle: 20, aspect: 2.5 };
const HEADGROUP_RADIUS = 3.2;
const BEAD_RADIUS = 1.2;
const BEAD_DOT_RADIUS = 0.6;
const SURFACE_DOT_RADIUS = 0.7;
const GRID_LINE_WIDTH = 1.6;
const GRID_LINE_DROP = 0.1;
const SIDE_BRIGHTNESS = 0.6;
const FADED = 0.86;

const COLORS = {
  headgroups: "rgb(143 151 84)",
  lipids: "rgb(185 198 191)",
  cholesterolHeads: "rgb(222 172 48)",
  cholesterol: "rgb(236 203 116)",
  dots: "rgb(26 26 26)",
  gridLines: "rgb(34 38 41)",
};

const STAGES = {
  membrane: {
    label: "Membrane",
    note: "Drag the membrane, or use the arrow keys, to rotate it.",
    extent: BILAYER,
    description: "A lipid bilayer with phosphate beads in olive, lipid tails in grey, and cholesterol in gold.",
    code: `import MDAnalysis as mda
from membrane_curvature.base import MembraneCurvature
from membrane_curvature.tests.datafiles import MEMB_GRO

universe = mda.Universe(MEMB_GRO)
`,
  },
  reference: {
    label: "Atoms of reference",
    note: "The dots show the PO4 beads selected as reference to derive the surface.",
    extent: BILAYER,
    description: "Only the phosphate beads of the upper leaflet are highlighted, coloured by height, with a black dot at the centre of each one. The rest of the membrane is faded.",
    code: `
upper_leaflet = 'resid 103-1023 and name PO4'
`,
  },
  surface: {
    label: "Surface",
    note: "The surface is a grid of 12 x 12 bins, about 20 Å wide each.",
    extent: UPPER_LEAFLET,
    description: "The surface derived from the atoms of reference on a grid of 12 by 12 bins, coloured by height, with the atoms of reference as black dots.",
    code: `
curvature = MembraneCurvature(
    universe,
    select=upper_leaflet,
    surface_method='binning',
    n_x_bins=12,
    n_y_bins=12,
).run()

surface = curvature.results.average_z_surface
`,
  },
};

const toChannels = (color) => color.match(/[\d.]+/g).slice(0, 3).map((channel) => channel / 255);
const repeat = (color, count) => Array.from({ length: count }, () => toChannels(color)).flat();
const everyThird = (values) => values.filter((_, index) => index % 3 === 2);

function tile(left, right, front, back, height, color) {
  return {
    corners: [[left, front, height], [right, front, height], [left, back, height], [right, back, height]],
    normal: [0, 0, 1],
    color,
  };
}

function quadMesh(quads) {
  return {
    positions: quads.flatMap(({ corners }) => corners.flat()),
    normals: quads.flatMap(({ normal }) => [normal, normal, normal, normal].flat()),
    colors: quads.flatMap(({ color }) => [color, color, color, color].flat()),
    triangles: quads.flatMap((_, index) => [0, 1, 2, 2, 1, 3].map((corner) => 4 * index + corner)),
  };
}

function gridMesh(heights, [width, depth], colorOf) {
  const bins = heights.length;
  const lineColor = toChannels(COLORS.gridLines);
  const xOf = (i) => (i / bins - 0.5) * width;
  const yOf = (j) => (j / bins - 0.5) * depth;
  const inset = GRID_LINE_WIDTH / 2;

  const quads = heights.flatMap((row, i) => row.flatMap((height, j) => {
    const [left, right, front, back] = [xOf(i), xOf(i + 1), yOf(j), yOf(j + 1)];
    const cell = [
      tile(left, right, front, back, height - GRID_LINE_DROP, lineColor),
      tile(left + inset, right - inset, front + inset, back - inset, height, colorOf(height)),
    ];
    const sideColor = (other) => colorOf(Math.max(height, other)).map((channel) => channel * SIDE_BRIGHTNESS);
    const nextX = heights[i + 1]?.[j];
    const nextY = row[j + 1];
    if (nextX !== undefined) {
      cell.push({
        corners: [[right, front, height], [right, back, height], [right, front, nextX], [right, back, nextX]],
        normal: [1, 0, 0],
        color: sideColor(nextX),
      });
    }
    if (nextY !== undefined) {
      cell.push({
        corners: [[left, back, height], [right, back, height], [left, back, nextY], [right, back, nextY]],
        normal: [0, 1, 0],
        color: sideColor(nextY),
      });
    }
    return cell;
  }));
  return quadMesh(quads);
}

function buildStages(renderer, { unit, box, beads, surface }) {
  const centres = Object.fromEntries(Object.entries(beads).map(([kind, values]) => [kind, values.map((value) => value * unit)]));
  const heights = everyThird(centres.reference);
  const range = VIEWS.surface.rangeOf(heights);
  const colorOf = (z) => toChannels(VIEWS.surface.colormap((z - range[0]) / (range[1] - range[0])));
  const spheres = (kind, radius, colors, dotRadius) => renderer.spheres({ centres: centres[kind], radius, colors, dotRadius });
  const uniformSpheres = (kind, radius, color) => spheres(kind, radius, repeat(color, centres[kind].length / 3));

  const others = [
    uniformSpheres("headgroups", HEADGROUP_RADIUS, COLORS.headgroups),
    uniformSpheres("cholesterolHeads", HEADGROUP_RADIUS, COLORS.cholesterolHeads),
    uniformSpheres("lipids", BEAD_RADIUS, COLORS.lipids),
    uniformSpheres("cholesterol", BEAD_RADIUS, COLORS.cholesterol),
  ];
  return {
    membrane: [uniformSpheres("reference", HEADGROUP_RADIUS, COLORS.headgroups), ...others].map((shape) => ({ shape })),
    reference: [
      ...others.map((shape) => ({ shape, fade: FADED })),
      { shape: spheres("reference", HEADGROUP_RADIUS, heights.flatMap(colorOf), BEAD_DOT_RADIUS), isOnTop: true },
    ],
    surface: [
      { shape: renderer.surface(gridMesh(surface, box, colorOf)) },
      { shape: uniformSpheres("reference", SURFACE_DOT_RADIUS, COLORS.dots), isOnTop: true },
    ],
  };
}

function legend(entries) {
  return htmlElement("div", { className: "lab-key" }, entries.map(([color, label]) => {
    const swatch = htmlElement("span", { className: "lab-swatch" });
    swatch.style.background = color;
    return htmlElement("small", { className: "lab-legend" }, [swatch, label]);
  }));
}

async function mount(figure) {
  const code = codeSteps(Object.values(STAGES).map((stage) => stage.code));
  figure.prepend(code.node);

  const canvas = htmlElement("canvas", { tabIndex: 0, className: "lab-3d" });
  canvas.setAttribute("role", "img");
  const renderer = createRenderer(canvas);
  if (!renderer) {
    figure.prepend(htmlElement("p", { textContent: "This widget needs WebGL 2, which is not available in your browser." }));
    return;
  }
  const showCode = (stage) => code.show(Object.keys(STAGES).indexOf(stage));
  const state = { stage: "membrane", ...DEFAULT_VIEW };
  showCode(state.stage);
  code.node.hidden = true;

  const snapshot = await fetch(`/assets/data/${figure.dataset.source}.json`).then((response) => response.json());
  const shapes = buildStages(renderer, snapshot);

  const orientation = axes();
  const scale = colorbar();
  scale.showLabels(VIEWS.surface.colormap, { low: "low", middle: axisLabel(VIEWS.surface), high: "high" });
  const membraneKey = legend([
    [COLORS.headgroups, "Phosphate beads (PO4)"],
    [COLORS.lipids, "Other lipid beads"],
    [COLORS.cholesterolHeads, "Cholesterol"],
  ]);
  const heightKey = htmlElement("div", { className: "lab-key" }, [scale.node]);

  const stageNote = htmlElement("small", { className: "lab-hint" });

  let isPending = false;
  const render = () => {
    isPending = false;
    const { extent, description, note } = STAGES[state.stage];
    canvas.style.aspectRatio = extent.aspect;
    renderer.render({
      ...state,
      extent,
      background: toChannels(getComputedStyle(figure).backgroundColor),
      shapes: shapes[state.stage],
    });
    orientation.show(state);
    canvas.setAttribute("aria-label", description);
    stageNote.textContent = note;
    showCode(state.stage);
    membraneKey.hidden = state.stage !== "membrane";
    heightKey.hidden = state.stage === "membrane";
  };
  const update = (changes) => {
    Object.assign(state, changes);
    if (isPending) return;
    isPending = true;
    requestAnimationFrame(render);
  };

  onRotate(canvas, (azimuth, elevation) => update({
    azimuth: state.azimuth + azimuth,
    elevation: Math.min(Math.max(state.elevation + elevation, 0), HIGHEST_ELEVATION),
  }));
  new ResizeObserver(() => update()).observe(canvas);
  new MutationObserver(() => update()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-subtheme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => update());

  figure.prepend(
    htmlElement("div", { className: "lab-scene-controls" }, [
      choice({
        label: "What to show",
        options: Object.entries(STAGES).map(([value, { label }]) => ({ label, value })),
        value: state.stage,
        onChange: (stage) => update({ stage }),
      }),
      action({ label: "Reset view", onClick: () => update(DEFAULT_VIEW) }),
      stageNote,
    ]),
    htmlElement("div", { className: "lab-scene" }, [canvas, orientation.node]),
    membraneKey,
    heightKey,
    toggle({ label: "Show code", value: false, onChange: (isShown) => { code.node.hidden = !isShown; } }),
  );
  render();
}

document.querySelectorAll('[data-lab="selection"]').forEach(mount);
