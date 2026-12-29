import { choice, controls, htmlElement, readout } from "./controls.js";

const INDEX = "https://download.pytorch.org/whl";

const MEGABYTES = {
  "2.5.1": { linux: { cpu: 175, cu124: 908 }, mac: { cpu: 64 }, windows: { cpu: 205, cu124: 2511 } },
  "2.6.0": { linux: { cpu: 179, cu124: 768 }, mac: { cpu: 67 }, windows: { cpu: 207, cu124: 2532 } },
};
const PLATFORMS = { linux: "linux_x86_64", mac: "macosx_11_0_arm64", windows: "win_amd64" };

const ROWS = {
  version: { label: "PyTorch Build", options: { "2.5.1": "2.5.1", "2.6.0": "2.6.0" } },
  system: { label: "Your OS", options: { linux: "Linux", mac: "Mac", windows: "Windows" } },
  manager: { label: "Package", options: { pip: "pip", uv: "uv" } },
  python: { label: "Language", options: { cp311: "Python 3.11", cp312: "Python 3.12", cp313: "Python 3.13" } },
  build: { label: "Compute Platform", options: { cpu: "CPU", cu124: "CUDA 12.4" } },
};
const LIMITED_ROWS = ["build", "python"];

const supportsPython = ({ version, system, python }) => python !== "cp313" || version !== "2.5.1" || system === "linux";
const supportsBuild = ({ version, system, build }) => build in MEGABYTES[version][system];
const SUPPORTS = { build: supportsBuild, python: supportsPython };

function wheelName({ version, system, python, build }) {
  const tags = system === "mac" ? `${version}-${python}-none` : `${version}+${build}-${python}-${python}`;
  return `torch-${tags}-${PLATFORMS[system]}.whl`;
}

const COMMANDS = {
  pip: (selection) => `pip install ${INDEX}/${selection.build}/${wheelName(selection).replace("+", "%2B")}`,
  uv: ({ build }) => `uv sync --extra ${build}`,
};

function describe(selection) {
  const { version, system, manager, build } = selection;
  const megabytes = MEGABYTES[version][system][build];
  const size = megabytes < 1000 ? `${megabytes} MB` : `${(megabytes / 1000).toFixed(1)} GB`;
  const start = manager === "uv" ? `With torch==${version} in the pyproject.toml, uv finds` : "This installs";
  return `${start} ${wheelName(selection)}, of about ${size}.`;
}

function mount(figure) {
  const state = { version: "2.6.0", system: "linux", manager: "pip", python: "cp311", build: "cu124" };
  const code = htmlElement("code");
  const summary = readout();
  const buttons = {};

  const press = (row, value) => {
    state[row] = value;
    buttons[row].forEach((button, option) => button.setAttribute("aria-pressed", option === value));
  };

  const keepAvailable = (row) => {
    const available = [...buttons[row].keys()].filter((option) => SUPPORTS[row]({ ...state, [row]: option }));
    buttons[row].forEach((button, option) => { button.disabled = !available.includes(option); });
    if (!available.includes(state[row])) press(row, available.at(-1));
  };

  const render = () => {
    LIMITED_ROWS.forEach(keepAvailable);
    code.textContent = COMMANDS[state.manager](state);
    summary.textContent = describe(state);
  };

  const rows = Object.entries(ROWS).map(([row, { label, options }]) => {
    const group = choice({
      label,
      options: Object.entries(options).map(([value, text]) => ({ label: text, value })),
      value: state[row],
      onChange: (value) => {
        state[row] = value;
        render();
      },
    });
    buttons[row] = group.options;
    return htmlElement("div", { className: "lab-picker" }, [htmlElement("span", { textContent: label }), group]);
  });

  figure.prepend(
    controls(rows),
    htmlElement("div", { className: "lab-command" }, [htmlElement("small", { textContent: "Run this Command" }), code]),
    summary,
  );
  render();
}

document.querySelectorAll('[data-lab="wheels"]').forEach(mount);
