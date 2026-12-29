const READING_LINE = 160;

const anchorOf = ({ hash }) => decodeURIComponent(hash.slice(1));

export function followScroll(links) {
  const sections = links.map((link) => document.getElementById(anchorOf(link))).filter(Boolean);
  if (!sections.length) return;

  const lastScreenSection = () => {
    const target = sections.find(({ id }) => id === anchorOf(location));
    return target?.getBoundingClientRect().top >= 0 ? target : sections.at(-1);
  };

  const visibleSection = () => {
    const isPageEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    if (isPageEnd && scrollY > 0) return lastScreenSection();
    return sections.findLast((section) => section.getBoundingClientRect().top <= READING_LINE);
  };

  const markVisibleSection = () => {
    const section = visibleSection();
    links.forEach((link) => {
      if (section?.id === anchorOf(link)) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  addEventListener("hashchange", markVisibleSection);
  addEventListener("scroll", markVisibleSection, { passive: true });
  markVisibleSection();
}
