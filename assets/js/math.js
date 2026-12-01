const DELIMITERS = [
  { left: "\\[", right: "\\]", display: true },
  { left: "\\(", right: "\\)", display: false },
  { left: "$", right: "$", display: false },
];

const mathContainers = new Set(
  Array.from(document.querySelectorAll(".math"), (element) =>
    element.closest(".summary-body, .doc-body"),
  ),
);

mathContainers.forEach((container) => {
  if (container) window.renderMathInElement(container, { delimiters: DELIMITERS, throwOnError: false });
});
