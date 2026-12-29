import { choice, controls, htmlElement, readout } from "./controls.js";
import { quoted } from "./notation.js";

const INPUT = ["The", "model", "reads", "every", "word"];
const OUTPUT = ["El", "modelo", "lee", "cada", "palabra"];

const isEarlierOrSame = (from, to) => to.index <= from.index;

const ARCHITECTURES = {
  encoder: {
    label: "Encoder-only",
    rows: [{ name: "Sequence", tokens: INPUT }],
    start: { row: 0, index: 2 },
    sees: () => true,
    describe: ({ text }) => `${quoted(text)} sees the full sequence, before and after. If we hide it, the model can guess it from both sides.`,
  },
  decoder: {
    label: "Decoder-only",
    rows: [{ name: "Sequence", tokens: INPUT }],
    start: { row: 0, index: 2 },
    sees: isEarlierOrSame,
    describe: ({ text, index }) => `${quoted(text)} sees ${index ? "itself and the tokens before it" : "only itself"}. From there, the model predicts the token that comes next.`,
  },
  both: {
    label: "Encoder–decoder",
    rows: [{ name: "Input (encoder)", tokens: INPUT }, { name: "Output (decoder)", tokens: OUTPUT }],
    start: { row: 1, index: 2 },
    sees: (from, to) => to.row === 0 || (from.row === 1 && isEarlierOrSame(from, to)),
    describe: ({ text, row, index }) => (row === 0
      ? `${quoted(text)} is in the encoder. It sees the full input, and nothing of the output.`
      : `${quoted(text)} sees the full input through cross-attention, and ${index ? "the output written so far" : "only itself in the output"}.`),
  },
};

function markOf(from, to, isVisible) {
  if (!isVisible) return "⊗";
  if (to.row !== from.row) return "↑";
  if (to.index === from.index) return "□";
  return to.index < from.index ? "←" : "→";
}

function buildToken(text, row, index, onSelect) {
  const mark = htmlElement("span", { className: "lab-token-mark" });
  mark.setAttribute("aria-hidden", "true");
  const button = htmlElement("button", { type: "button", className: "lab-token" }, [mark, text]);
  const token = { text, row, index, button, mark };
  button.addEventListener("click", () => onSelect(token));
  return token;
}

function mount(figure) {
  const rows = htmlElement("div", { className: "lab-token-rows" });
  const summary = readout();
  let architecture;
  let tokens;

  const select = (selected) => {
    tokens.forEach((token) => {
      const isVisible = architecture.sees(selected, token);
      token.mark.textContent = markOf(selected, token, isVisible);
      token.button.classList.toggle("is-visible", isVisible);
      token.button.classList.toggle("is-hidden", !isVisible);
      token.button.setAttribute("aria-pressed", token === selected);
      token.button.setAttribute("aria-label", `${token.text}, ${isVisible ? "visible" : "hidden"}`);
    });
    summary.textContent = architecture.describe(selected);
  };

  const show = (name) => {
    architecture = ARCHITECTURES[name];
    const byRow = architecture.rows.map((row, position) => row.tokens.map((text, index) => buildToken(text, position, index, select)));
    tokens = byRow.flat();
    rows.replaceChildren(...architecture.rows.flatMap(({ name: rowName }, position) => [
      htmlElement("small", { className: "lab-token-label", textContent: rowName }),
      htmlElement("div", { className: "lab-tokens" }, byRow[position].map(({ button }) => button)),
    ]));
    select(byRow[architecture.start.row][architecture.start.index]);
  };

  figure.prepend(
    controls([
      choice({
        label: "Architecture",
        options: Object.entries(ARCHITECTURES).map(([value, { label }]) => ({ label, value })),
        value: "encoder",
        onChange: show,
      }),
    ]),
    rows,
    summary,
  );
  show("encoder");
}

document.querySelectorAll('[data-lab="visibility"]').forEach(mount);
