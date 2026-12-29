import { choice, controls, htmlElement, readout } from "./controls.js";
import { quoted } from "./notation.js";

const TOKENS = ["the", "tired", "dog", "sleeps"];
const QUERIES = [[1, 0, 2, 0], [0, 1, 2, 0], [0, 3, 0, 1], [0, 0, 2, 1]];
const KEYS = [[1, 0, 0, 0], [0, 2, 0, 1], [0, 1, 3, 0], [0, 0, 1, 3]];
const VALUES = [[0, 0], [0, 2], [4, 0], [1, 3]];

const dot = (first, second) => first.reduce((total, value, index) => total + value * second[index], 0);

function softmax(scores) {
  const powers = scores.map(Math.exp);
  const total = powers.reduce((sum, power) => sum + power, 0);
  return powers.map((power) => power / total);
}

const columnOf = (matrix, index) => matrix.map((row) => row[index]);

const scores = QUERIES.map((query) => KEYS.map((key) => dot(query, key)));
const scale = Math.sqrt(KEYS[0].length);
const scaled = scores.map((row) => row.map((score) => score / scale));
const weights = scaled.map(softmax);
const outputs = weights.map((row) => VALUES[0].map((_, index) => dot(row, columnOf(VALUES, index))));

const percent = (value) => `${Math.round(100 * value)}%`;
const strongestIn = (row) => row.indexOf(Math.max(...row));

const STEPS = {
  scores: {
    label: "1. Scores",
    matrix: scores,
    columns: TOKENS,
    tint: "lab-cell-score",
    format: String,
    describe: (row) => {
      const best = strongestIn(scores[row]);
      const products = QUERIES[row].map((value, index) => `${value}×${KEYS[best][index]}`).join(" + ");
      return `The query of ${quoted(TOKENS[row])} matches the key of ${quoted(TOKENS[best])} best: ${products} = ${scores[row][best]}.`;
    },
  },
  scaling: {
    label: "2. Scaling",
    matrix: scaled,
    columns: TOKENS,
    tint: "lab-cell-score",
    format: (value) => value.toFixed(1),
    describe: (row) => {
      const best = strongestIn(scores[row]);
      return `The keys have ${KEYS[0].length} numbers, and every score is divided by √${KEYS[0].length} = ${scale}. The ${scores[row][best]} for ${quoted(TOKENS[best])} becomes ${scaled[row][best].toFixed(1)}.`;
    },
  },
  softmax: {
    label: "3. Softmax",
    matrix: weights,
    columns: TOKENS,
    tint: "lab-cell-weight",
    format: percent,
    describe: (row) => {
      const best = strongestIn(weights[row]);
      return `Before rounding, each row now adds up to 1. ${quoted(TOKENS[row])} gives ${percent(weights[row][best])} of its attention to ${quoted(TOKENS[best])}.`;
    },
  },
  sum: {
    label: "4. Weighted sum",
    matrix: outputs,
    columns: ["Output, 1st number", "Output, 2nd number"],
    tint: "lab-cell-value",
    format: (value) => value.toFixed(2),
    describe: (row) => {
      const terms = VALUES.map((value, index) => `${weights[row][index].toFixed(2)} × [${value.join(", ")}]`).join(" + ");
      const result = outputs[row].map((value) => value.toFixed(2)).join(", ");
      return `The new vector of ${quoted(TOKENS[row])} mixes the four values: ${terms} = [${result}].`;
    },
  },
};

function buildRow(index, { matrix, tint, format }, largest, onSelect, selectedRow) {
  const isSelected = index === selectedRow;
  const button = htmlElement("button", { type: "button", textContent: TOKENS[index] });
  button.setAttribute("aria-pressed", isSelected);
  button.addEventListener("click", () => onSelect(index));
  const cells = matrix[index].map((value) => {
    const cell = htmlElement("td", { className: tint, textContent: format(value) });
    cell.style.setProperty("--strength", `${Math.round((60 * value) / largest)}%`);
    return cell;
  });
  return htmlElement("tr", { className: isSelected ? "is-selected" : "" }, [htmlElement("th", { scope: "row" }, [button]), ...cells]);
}

function mount(figure) {
  const state = { step: "scores", row: 3 };
  const head = htmlElement("thead");
  const body = htmlElement("tbody");
  const summary = readout();

  const render = () => {
    const step = STEPS[state.step];
    const largest = Math.max(...step.matrix.flat());
    head.replaceChildren(htmlElement("tr", {}, [
      htmlElement("td"),
      ...step.columns.map((name) => htmlElement("th", { scope: "col", textContent: name })),
    ]));
    body.replaceChildren(...TOKENS.map((_, index) => buildRow(index, step, largest, selectRow, state.row)));
    summary.textContent = step.describe(state.row);
  };

  const selectRow = (row) => {
    state.row = row;
    render();
    body.querySelector('[aria-pressed="true"]').focus();
  };

  figure.prepend(
    controls([
      choice({
        label: "Step",
        options: Object.entries(STEPS).map(([value, { label }]) => ({ label, value })),
        value: state.step,
        onChange: (step) => {
          state.step = step;
          render();
        },
      }),
    ]),
    htmlElement("table", { className: "lab-matrix lab-attention" }, [head, body]),
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="attention"]').forEach(mount);
