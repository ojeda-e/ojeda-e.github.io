import { htmlElement } from "./controls.js";

export function codeSteps(steps) {
  const blocks = steps.map((step) => htmlElement("code", { textContent: step }));
  const node = htmlElement("div", { className: "lab-code language-python" }, [htmlElement("pre", {}, blocks)]);

  const show = (current) => blocks.forEach((block, index) => {
    block.hidden = index > current;
    block.classList.toggle("is-earlier", index < current);
  });

  return { node, show };
}
