import { choice, controls, htmlElement, readout } from "./controls.js";

const MODELS = {
  logistic: { label: "Logistic regression", counts: { tn: 146, fp: 27, fn: 25, tp: 2 }, rocAuc: 0.5667, prAuc: 0.1508 },
  network: { label: "Neural network", counts: { tn: 173, fp: 0, fn: 27, tp: 0 }, rocAuc: 0.5778, prAuc: 0.1661 },
  lazy: { label: "Always inactive", counts: { tn: 173, fp: 0, fn: 27, tp: 0 }, rocAuc: null, prAuc: null },
};

const CELLS = [
  { key: "tn", row: "Actually inactive", column: "Predicted inactive", correct: true },
  { key: "fp", row: "Actually inactive", column: "Predicted active", correct: false },
  { key: "fn", row: "Actually active", column: "Predicted inactive", correct: false },
  { key: "tp", row: "Actually active", column: "Predicted active", correct: true },
];

const ratio = (top, bottom) => (bottom === 0 ? 0 : top / bottom);
const format = (value) => (value === null ? "–" : value.toFixed(3));

function scoresOf({ counts, rocAuc, prAuc }) {
  const { tn, fp, fn, tp } = counts;
  const precision = ratio(tp, tp + fp);
  const recall = ratio(tp, tp + fn);
  return [
    { label: "Accuracy", value: ratio(tp + tn, tp + tn + fp + fn) },
    { label: "ROC-AUC", value: rocAuc },
    { label: "PR-AUC", value: prAuc },
    { label: "Precision", value: precision },
    { label: "Recall", value: recall },
    { label: "F1 score", value: ratio(2 * precision * recall, precision + recall) },
  ];
}

function buildMatrix() {
  const cells = Object.fromEntries(CELLS.map(({ key, correct }) => [
    key,
    htmlElement("td", { className: correct ? "lab-cell-right" : "lab-cell-wrong" }),
  ]));
  const headerCell = (text) => htmlElement("th", { scope: "col", textContent: text });
  const table = htmlElement("table", { className: "lab-matrix" }, [
    htmlElement("thead", {}, [htmlElement("tr", {}, [htmlElement("td", {}), headerCell("Predicted inactive"), headerCell("Predicted active")])]),
    htmlElement("tbody", {}, ["Actually inactive", "Actually active"].map((name, index) => htmlElement("tr", {}, [
      htmlElement("th", { scope: "row", textContent: name }),
      ...CELLS.slice(2 * index, 2 * index + 2).map(({ key }) => cells[key]),
    ]))),
  ]);
  return { table, cells };
}

function buildScores() {
  const tiles = scoresOf(Object.values(MODELS)[0]).map(({ label }) => ({
    label,
    value: htmlElement("strong", { className: "lab-tile" }),
  }));
  const node = htmlElement("div", { className: "lab-metrics" }, tiles.map(({ label, value }) => htmlElement("div", {}, [
    htmlElement("small", { textContent: label }),
    value,
  ])));
  return { node, tiles };
}

function describe(name, { counts }) {
  const { fn, tp } = counts;
  const found = tp === 0 ? "none" : String(tp);
  const ending = tp === 0 ? " Nothing was flagged as active, which is why precision, recall and F1 are zero." : "";
  if (name === "lazy") {
    return `A model that never flags a compound gets the same ${tp + fn} wrong, and the same accuracy as the neural network. The two AUC metrics need a score for each compound, not a label, which is why they are empty here.`;
  }
  return `The ${MODELS[name].label.toLowerCase()} found ${found} of the ${tp + fn} active compounds in the test set.${ending}`;
}

function mount(figure) {
  const { table, cells } = buildMatrix();
  const { node, tiles } = buildScores();
  const summary = readout();
  let current = "logistic";

  const render = () => {
    const model = MODELS[current];
    CELLS.forEach(({ key }) => {
      cells[key].textContent = model.counts[key];
    });
    scoresOf(model).forEach(({ value }, index) => {
      tiles[index].value.textContent = format(value);
    });
    summary.textContent = describe(current, model);
  };

  figure.prepend(
    controls([
      choice({
        label: "Model",
        options: Object.entries(MODELS).map(([value, { label }]) => ({ label, value })),
        value: current,
        onChange: (value) => {
          current = value;
          render();
        },
      }),
    ]),
    table,
    node,
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="confusion"]').forEach(mount);
