const LAST_SHOWN = "quotes:last";

const QUOTES = [
  { text: "Receive without pride, let go without attachment.", source: "VIII.33" },
  { text: "The art of living is more like wrestling than dancing.", source: "VII.61" },
  { text: "To love only what happens, what was destined. No greater harmony.", source: "VII.57" },
  { text: "There is no nature which is inferior to art; for the arts imitate the natures of things.", source: "XI.10" },
  { text: "Asia and Europe are corners of the universe: all the sea a drop in the universe; Athos a little clod of the universe: all the present time is a point in eternity. All things are small, changeable, perishable.", source: "VI.36" },
  { text: "Constantly test your mental impressions, each one individually, if you can: investigate the cause, identify the emotion, apply the analysis of logic.", source: "VIII.13" },
  { text: "The soul becomes dyed with the color of its thoughts.", source: "V.16" },
];

function pickQuote() {
  const unseen = QUOTES.filter(({ source }) => source !== localStorage.getItem(LAST_SHOWN));
  return unseen[Math.floor(Math.random() * unseen.length)];
}

document.querySelectorAll(".quotes").forEach((figure) => {
  const { text, source } = pickQuote();
  figure.querySelector("blockquote").textContent = text;
  figure.querySelector(".quote-source").textContent = source;
  localStorage.setItem(LAST_SHOWN, source);
});
