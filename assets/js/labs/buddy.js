import { action, choice, htmlElement, readout } from "./controls.js";

const SCREEN = { width: 80, height: 160 };
const CELL = { width: 6, height: 8 };
const FIRST_CHARACTER = 32;
const GLYPH_WIDTH = 5;
const TICK = 200;
const REACTION = 2000;
const QUICK_ANSWER = 5;
const IMPATIENT = 10;
const BODY_TOP = 30;
const OVERLAY_TOP = 6;
const PANEL_TOP = 82;

const LAYOUTS = { plus: { centre: 67, scale: 2 }, classic: { centre: 40, scale: 1 } };

const COLORS = {
  screen: "#000",
  text: "#fff",
  dim: "#848284",
  yellow: "#ff0",
  cyan: "#0ff",
  pink: "#ff0084",
  green: "#0f0",
  hot: "#ff4500",
};

const ORBIT = [[0, -5], [5, -3], [7, 0], [5, 3], [0, 5], [-5, 3], [-7, 0], [-5, -3]];
const DOTS = [".  ", ".. ", "...", " ..", "  .", "   "];

const MOOD_NAMES = { asleep: "asleep", busy: "busy", asking: "asking for permission", shaken: "dizzy", loved: "happy, with hearts" };

const PARTICLES = {
  asleep: (tick) =>
    [0, 4, 8].map((delay, index) => {
      const drift = (tick + delay) % 12;
      return { text: index % 2 ? "Z" : "z", x: 14 + index * 5 + drift, y: 18 - drift, color: index % 2 ? COLORS.text : COLORS.dim };
    }),
  busy: (tick) => [{ text: DOTS[tick % DOTS.length], x: 22, y: 14, color: COLORS.text }],
  asking: (tick) => [
    ...((tick >> 1) & 1 ? [{ text: "!", x: -4, y: 0, color: COLORS.yellow }] : []),
    ...(Math.floor(tick / 3) & 1 ? [{ text: "!", x: 4, y: 4, color: COLORS.yellow }] : []),
  ],
  shaken: (tick) =>
    [COLORS.cyan, COLORS.yellow].map((color, index) => {
      const [x, y] = ORBIT[(tick + index * 4) % ORBIT.length];
      return { text: "*", x: x - 2, y: 6 + y, color };
    }),
  loved: (tick) =>
    Array.from({ length: 5 }, (_, index) => {
      const rise = (tick + index * 4) % 16;
      return { text: "v", x: index * 8 - 21 + (Math.floor(rise / 3) & 1) * 2, y: 16 - rise, color: COLORS.pink };
    }),
};

function createPrinter(context, glyphs) {
  const printCharacter = (character, x, y, color, scale) => {
    context.fillStyle = COLORS.screen;
    context.fillRect(x, y, CELL.width * scale, CELL.height * scale);
    context.fillStyle = color;
    const start = (character.charCodeAt(0) - FIRST_CHARACTER) * GLYPH_WIDTH;
    glyphs.slice(start, start + GLYPH_WIDTH).forEach((bits, column) => {
      for (let row = 0; row < CELL.height; row += 1) {
        if ((bits >> row) & 1) context.fillRect(x + column * scale, y + row * scale, scale, scale);
      }
    });
  };

  return (text, { x, y, color = COLORS.text, scale = 1 }) => {
    let cursor = { x, y };
    [...text].forEach((character) => {
      if (cursor.x + CELL.width * scale > SCREEN.width) cursor = { x: 0, y: cursor.y + CELL.height * scale };
      printCharacter(character, cursor.x, cursor.y, color, scale);
      cursor.x += CELL.width * scale;
    });
  };
}

function drawPet(print, { color, moods }, mood, tick, { centre, scale }) {
  const { poses, sequence, ticksPerPose, top, shiftX, shiftY } = moods[mood];
  const beat = Math.floor(tick / ticksPerPose) % sequence.length;
  const firstLine = BODY_TOP * scale - (scale - 1) * 14;
  poses[sequence[beat]].forEach((line, index) => {
    const drawing = line.trim();
    print(drawing, {
      x: centre - (drawing.length * CELL.width * scale) / 2 + (shiftX[beat] ?? 0) * scale,
      y: firstLine + (top + (shiftY[beat] ?? 0) + index * CELL.height) * scale,
      color,
      scale,
    });
  });
  PARTICLES[mood](tick).forEach((particle) =>
    print(particle.text, { x: centre + particle.x * scale, y: (OVERLAY_TOP + particle.y) * scale, color: particle.color, scale }));
}

function drawRequest(context, print, waited) {
  context.fillStyle = COLORS.dim;
  context.fillRect(0, PANEL_TOP, SCREEN.width, 1);
  print(`approve? ${Math.min(waited, 99)}s`, { x: 4, y: PANEL_TOP + 4, color: waited >= IMPATIENT ? COLORS.hot : COLORS.dim });
  print("Bash", { x: 4, y: PANEL_TOP + 16, scale: 2 });
  print("pio run", { x: 4, y: PANEL_TOP + 36, color: COLORS.dim });
  print("A: approve", { x: 4, y: PANEL_TOP + 54, color: COLORS.green });
  print("B: deny", { x: 4, y: PANEL_TOP + 64, color: COLORS.hot });
}

const MESSAGES = {
  asleep: ["No Claude", "connected"],
  busy: ["> Read", "> Edit", "> Bash"],
  shaken: ["> Bash"],
  loved: ["sent..."],
};

function drawMessages(print, lines) {
  lines.forEach((line, index) =>
    print(line, {
      x: 4,
      y: SCREEN.height - 2 - (lines.length - index) * CELL.height,
      color: index === lines.length - 1 ? COLORS.text : COLORS.dim,
    }));
}

function createStick() {
  const screen = htmlElement("canvas", { width: SCREEN.width, height: SCREEN.height });
  screen.setAttribute("role", "img");
  const approve = htmlElement("button", { type: "button", className: "stick-front", textContent: "A" });
  approve.setAttribute("aria-label", "A: approve");
  const deny = htmlElement("button", { type: "button", className: "stick-side", textContent: "B" });
  deny.setAttribute("aria-label", "B: deny");
  return { screen, approve, deny, body: htmlElement("div", { className: "stick" }, [screen, approve, deny]) };
}

async function mount(figure) {
  const { glyphs, pets } = await (await fetch(`/assets/data/${figure.dataset.source}.json`)).json();
  const { screen, approve, deny, body } = createStick();
  const context = screen.getContext("2d");
  const print = createPrinter(context, glyphs);
  const status = readout();
  const state = { pet: "puppy", mood: "asking", layout: "classic", tick: 0, askedAt: Date.now(), reaction: null };
  let timer = null;

  const secondsWaited = () => Math.floor((Date.now() - state.askedAt) / 1000);
  const isAsking = () => state.mood === "asking" && !state.reaction;

  const draw = () => {
    const mood = state.reaction ?? state.mood;
    context.fillStyle = COLORS.screen;
    context.fillRect(0, 0, SCREEN.width, SCREEN.height);
    if (isAsking()) drawRequest(context, print, secondsWaited());
    else drawMessages(print, state.reaction ? MESSAGES.loved : MESSAGES[mood]);
    drawPet(print, pets[state.pet], mood, state.tick, LAYOUTS[state.layout]);
    approve.disabled = deny.disabled = !isAsking();
    screen.setAttribute("aria-label", `M5Stick screen with a ${state.pet} that is ${MOOD_NAMES[mood]}`);
  };

  const ask = () => {
    state.reaction = null;
    state.askedAt = Date.now();
    status.textContent = state.mood === "asking" ? "Claude wants to run a command. Press A or B on the stick." : "";
    draw();
  };

  const answer = (reaction, message) => {
    state.reaction = reaction;
    status.textContent = message;
    draw();
    const { mood } = state;
    setTimeout(() => {
      if (state.reaction && state.mood === mood) ask();
    }, REACTION);
  };

  const play = () => {
    timer = setInterval(() => {
      state.tick += 1;
      draw();
    }, TICK);
  };

  const stop = () => {
    clearInterval(timer);
    timer = null;
  };

  const motion = action({
    label: "Pause",
    onClick: () => {
      if (timer) stop();
      else play();
      motion.textContent = timer ? "Pause" : "Play";
    },
  });

  approve.addEventListener("click", () => {
    const waited = secondsWaited();
    if (waited < QUICK_ANSWER) answer("loved", "Approved in under 5 seconds, so you get hearts!");
    else answer("busy", `Approved after ${waited} seconds. Hearts are only for answers under 5 seconds.`);
  });
  deny.addEventListener("click", () => answer("busy", "Denied. Claude won't run it."));

  figure.prepend(
    htmlElement("div", { className: "stick-lab" }, [
      body,
      htmlElement("div", { className: "stick-options" }, [
        choice({
          label: "Pet",
          options: [{ label: "Puppy", value: "puppy" }, { label: "Cat", value: "cat" }, { label: "Penguin", value: "penguin" }],
          value: state.pet,
          onChange: (pet) => {
            state.pet = pet;
            draw();
          },
        }),
        choice({
          label: "What is happening",
          options: [{ label: "Asking", value: "asking" }, { label: "Busy", value: "busy" }, { label: "Asleep", value: "asleep" }, { label: "Shaken", value: "shaken" }],
          value: state.mood,
          onChange: (mood) => {
            state.mood = mood;
            ask();
          },
        }),
        choice({
          label: "Drawing code",
          options: [{ label: "After the fix", value: "classic" }, { label: "Before", value: "plus" }],
          value: state.layout,
          onChange: (layout) => {
            state.layout = layout;
            draw();
          },
        }),
        motion,
        status,
      ]),
    ]),
  );
  ask();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) motion.textContent = "Play";
  else play();
}

document.querySelectorAll('[data-lab="buddy"]').forEach(mount);
