import { followScroll } from "./scroll-spy.js";

const LABELS = { en: "On this page", es: "En esta página" };

const yearOf = (summary) => summary.querySelector("time").dateTime.slice(0, 4);

function addYearHeading(summary) {
  const heading = document.createElement("h2");
  heading.id = heading.textContent = yearOf(summary);
  summary.before(heading);
  return heading;
}

function outlineEntry(heading) {
  const link = document.createElement("a");
  link.href = `#${heading.id}`;
  link.textContent = heading.textContent;
  return link;
}

function groupPostsByYear() {
  const summaries = [...document.querySelectorAll(".summary")];
  if (!summaries.length) return;
  const firstOfEachYear = summaries.filter((summary, index) => !index || yearOf(summary) !== yearOf(summaries[index - 1]));
  const outline = document.createElement("nav");
  outline.className = "doc-outline";
  outline.append(...firstOfEachYear.map(addYearHeading).map(outlineEntry));
  document.querySelector(".doc-body").before(outline);
}

groupPostsByYear();
document.querySelector(".doc-outline")?.setAttribute("aria-label", LABELS[document.documentElement.lang] ?? LABELS.en);
followScroll([...document.querySelectorAll(".doc-outline a")]);
