import { action, controls, htmlElement, readout } from "./controls.js";
import { quoted } from "./notation.js";

const WORDS = ["warm", "warmer", "warmest"];

const joined = ([first, second]) => first + second;

function countPairs(words) {
  const pairs = new Map();
  words.forEach((tokens) => tokens.slice(1).forEach((second, index) => {
    const pair = [tokens[index], second];
    const key = pair.join(" ");
    const count = (pairs.get(key)?.count ?? 0) + 1;
    pairs.set(key, { pair, count });
  }));
  return [...pairs.values()].sort((a, b) => b.count - a.count || joined(a.pair).length - joined(b.pair).length);
}

function mergePair(tokens, [first, second]) {
  return tokens.reduce((merged, token) => {
    if (token === second && merged.at(-1) === first) {
      return [...merged.slice(0, -1), first + second];
    }
    return [...merged, token];
  }, []);
}

const chip = (content, className = "") => htmlElement("span", { className: `lab-token ${className}` }, [content]);

function wordRow(tokens, newest) {
  return htmlElement("div", { className: "lab-tokens" }, tokens.map((token) => chip(token, token === newest ? "is-visible" : "")));
}

function pairList(pairs) {
  return pairs.map(({ pair, count }, index) =>
    chip(`${pair.join(" + ")}: ${count}`, index === 0 && count > 1 ? "is-visible" : ""));
}

function describe(newest, [next]) {
  const result = newest ? `${quoted(newest)} is now a single token. ` : "Every word starts as single characters. ";
  if (next.count === 1) {
    return `${result}No other pair appears more than once, and the merging stops here.`;
  }
  return `${result}The next pair to merge is ${quoted(next.pair[0])} and ${quoted(next.pair[1])}, a pair that appears ${next.count} times.`;
}

function mount(figure) {
  const words = htmlElement("div", { className: "lab-token-rows" });
  const pairs = htmlElement("div", { className: "lab-tokens" });
  const summary = readout();
  let current;
  let newest;

  const render = () => {
    const counted = countPairs(current);
    words.replaceChildren(...current.map((tokens) => wordRow(tokens, newest)));
    pairs.replaceChildren(...pairList(counted));
    summary.textContent = describe(newest, counted);
    merge.disabled = counted[0].count === 1;
  };

  const restart = () => {
    current = WORDS.map((word) => [...word]);
    newest = null;
    render();
  };

  const merge = action({
    label: "Merge the top pair",
    onClick: () => {
      const [{ pair }] = countPairs(current);
      current = current.map((tokens) => mergePair(tokens, pair));
      newest = joined(pair);
      render();
    },
  });

  figure.prepend(
    controls([htmlElement("div", { className: "lab-actions" }, [merge, action({ label: "Start again", onClick: restart })])]),
    words,
    htmlElement("small", { className: "lab-token-label", textContent: "How often each pair appears" }),
    pairs,
    summary,
  );
  restart();
}

document.querySelectorAll('[data-lab="tokenizer"]').forEach(mount);
