import { svgElement } from "./svg.js";

const RESET_DELAY = 2000;
const STATES = {
  idle: { label: "Copy code", path: "M9 9h11v11H9zM5 15H4V4h11v1" },
  copied: { label: "Copied", path: "M4 12.5l5 5L20 6.5" },
  failed: { label: "Could not copy", path: "M6 6l12 12M18 6L6 18" },
};

const codeIn = (block) => block.innerText.replace(/^\n+|\s+$/g, "");

const icon = (path) => svgElement("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, [svgElement("path", { d: path })]);

function show(button, { label, path }) {
  button.title = label;
  button.setAttribute("aria-label", label);
  button.replaceChildren(icon(path));
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return STATES.copied;
  } catch {
    return STATES.failed;
  }
}

function copyButton(block) {
  const button = document.createElement("button");
  Object.assign(button, { type: "button", className: "copy-button" });
  button.setAttribute("aria-live", "polite");
  show(button, STATES.idle);

  let resetTimer;
  button.addEventListener("click", async () => {
    clearTimeout(resetTimer);
    show(button, await copy(codeIn(block)));
    resetTimer = setTimeout(() => show(button, STATES.idle), RESET_DELAY);
  });
  return button;
}

const BUTTON_CLEARANCE = 8;

function firstLineEnd(code) {
  const boxes = [...code.getClientRects()];
  const firstLineBoxes = boxes.filter((box) => box.top === boxes[0]?.top);
  return Math.max(...firstLineBoxes.map((box) => box.right));
}

function firstLineReaches(button, code) {
  return firstLineEnd(code) + BUTTON_CLEARANCE > button.getBoundingClientRect().left;
}

function markCrowded(block) {
  const frame = block.parentElement;
  frame.classList.toggle("is-crowded", firstLineReaches(frame.querySelector(".copy-button"), block.querySelector(":scope > code")));
}

const crowdedFrames = new ResizeObserver((entries) => entries.forEach(({ target }) => markCrowded(target)));

function addCopyButton(block) {
  const frame = document.createElement("div");
  frame.className = "code-frame";
  block.before(frame);
  frame.append(block, copyButton(block));
  crowdedFrames.observe(block);
}

if (navigator.clipboard) {
  const blocks = document.querySelectorAll("pre:has(> code)");
  blocks.forEach(addCopyButton);
  document.fonts.ready.then(() => blocks.forEach(markCrowded));
}
