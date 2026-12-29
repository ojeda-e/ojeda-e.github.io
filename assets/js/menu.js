import { followScroll } from "./scroll-spy.js";

const menuLinks = [...document.querySelectorAll(".site-nav p:first-child + ul a")];

function currentPageLink() {
  const [home, ...others] = menuLinks.filter((link) => !link.hash);
  if (location.pathname === home.pathname) return home;
  return others
    .filter((link) => location.pathname.startsWith(link.pathname))
    .sort((a, b) => b.pathname.length - a.pathname.length)[0];
}

currentPageLink()?.setAttribute("aria-current", "page");
followScroll(menuLinks.filter((link) => link.hash && link.pathname === location.pathname));

const menuToggle = document.querySelector(".menu-toggle");
const siteRail = document.querySelector(".site-rail");

function closeMenu() {
  menuToggle.setAttribute("aria-expanded", "false");
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuToggle.focus();
  }
});

document.addEventListener("click", (event) => {
  if (!siteRail.contains(event.target)) closeMenu();
});
