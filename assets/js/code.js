const HIGHLIGHT_JS = {
  src: "https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.13.0/highlight.min.js",
  integrity: "sha384-UMsiOjbmGv1ol2vjUtOTDPN71jmOgxg9XMx1COgalJlvYvOoWBCdSHphcif+1FuY",
};

const SHELL_COMMANDS = ["git", "gmx", "pio", "pip", "python", "uv"];

const codeBlocks = document.querySelectorAll('[class*="language-"] pre code');

function recognizeShellCommands() {
  const bash = window.hljs.getLanguage("bash").rawDefinition();
  bash.keywords.built_in.push(...SHELL_COMMANDS);
  window.hljs.registerLanguage("bash", () => bash);
}

function highlightBlocks() {
  recognizeShellCommands();
  codeBlocks.forEach((block) => {
    const wrapper = block.closest('[class*="language-"]');
    const language = wrapper.className.match(/language-([\w-]+)/)[1];
    if (!window.hljs.getLanguage(language)) return;
    block.innerHTML = window.hljs.highlight(block.textContent, { language }).value;
  });
}

if (codeBlocks.length > 0) {
  const script = document.createElement("script");
  Object.assign(script, HIGHLIGHT_JS, { crossOrigin: "anonymous", onload: highlightBlocks });
  document.head.append(script);
}
