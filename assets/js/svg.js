const SVG = "http://www.w3.org/2000/svg";

export function svgElement(name, attributes, children = []) {
  const node = document.createElementNS(SVG, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  node.append(...children);
  return node;
}

export const svgText = (content, attributes) => svgElement("text", attributes, [content]);
