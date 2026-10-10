function htmlElement(name, properties = {}, children = []) {
  const node = Object.assign(document.createElement(name), properties);
  node.append(...children);
  return node;
}

export function slider({ label, min, max, step = 1, value, format = String, onChange }) {
  const output = htmlElement("output", { textContent: format(value) });
  const input = htmlElement("input", { type: "range", min, max, step, value });
  input.addEventListener("input", () => {
    output.textContent = format(input.valueAsNumber);
    onChange(input.valueAsNumber);
  });
  return htmlElement("label", { className: "lab-slider" }, [htmlElement("span", { textContent: label }), input, output]);
}

export function choice({ label, options, value, onChange }) {
  const buttons = options.map((option) => {
    const button = htmlElement("button", { type: "button", textContent: option.label });
    button.setAttribute("aria-pressed", option.value === value);
    button.addEventListener("click", () => {
      buttons.forEach((other) => other.setAttribute("aria-pressed", other === button));
      onChange(option.value);
    });
    return button;
  });
  const group = htmlElement("div", { className: "lab-choice" }, buttons);
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", label);
  return group;
}

export function toggle({ label, value, onChange }) {
  const input = htmlElement("input", { type: "checkbox", checked: value });
  input.addEventListener("change", () => onChange(input.checked));
  return htmlElement("label", { className: "lab-toggle" }, [input, label]);
}

export function action({ label, onClick }) {
  const button = htmlElement("button", { type: "button", className: "lab-action", textContent: label });
  button.addEventListener("click", onClick);
  return button;
}

export function controls(children) {
  return htmlElement("div", { className: "lab-controls" }, children);
}

export function readout() {
  const node = htmlElement("p", { className: "lab-readout" });
  node.setAttribute("aria-live", "polite");
  return node;
}

export function legendKey(legend) {
  const entries = legend.map(({ label, color }) =>
    htmlElement("span", { className: "lab-legend" }, [htmlElement("span", { className: `lab-swatch data-${color}` }), label]));
  return htmlElement("div", { className: "lab-key" }, entries);
}

export { htmlElement };
