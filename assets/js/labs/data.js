import { htmlElement } from "./controls.js";

export function mountWithData(name, mount) {
  document.querySelectorAll(`[data-lab="${name}"]`).forEach(async (figure) => {
    let data;
    try {
      const response = await fetch(`/assets/data/${figure.dataset.source}.json`);
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      data = await response.json();
    } catch (error) {
      figure.prepend(htmlElement("p", { textContent: "This figure could not load its data." }));
      return;
    }
    mount(figure, data);
  });
}
