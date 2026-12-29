const NOTE_HOSTS = ".doc-body :is(figure, details, p)";
const IMAGE_ROWS = 3;
const CARD_ID = "sidenote-card";
const CARD_GAP = 8;

function clamp(value, low, high) {
	return Math.min(Math.max(value, low), high);
}

function unionBox(elements) {
	const boxes = elements.map((element) => element.getBoundingClientRect());
	const top = Math.min(...boxes.map((box) => box.top));
	const bottom = Math.max(...boxes.map((box) => box.bottom));
	const left = Math.min(...boxes.map((box) => box.left));
	return { top, left, height: bottom - top };
}

function pointIn(box, share) {
	return { x: box.left, y: box.top + box.height * clamp(share, 0, 1) };
}

function codeLinePoint(code, line) {
	const box = code.getBoundingClientRect();
	const style = getComputedStyle(code);
	return { x: box.left, y: box.top + parseFloat(style.paddingTop) + (line - 0.5) * parseFloat(style.lineHeight) };
}

function notePoint(host, note, index, count) {
	const code = host.querySelector("pre");
	const line = note.style.getPropertyValue("--code-line");
	if (code && line) {
		return codeLinePoint(code, parseFloat(line));
	}
	const top = note.style.getPropertyValue("--note-top");
	const rows = host.querySelectorAll(":scope > table tr");
	if (rows.length && top) {
		const row = rows[clamp(Math.floor((parseFloat(top) / 100) * rows.length), 0, rows.length - 1)];
		return pointIn((row.cells[0] ?? row).getBoundingClientRect(), 0.5);
	}
	const image = host.querySelector(":scope > img");
	if (image && !top) {
		return pointIn(image.getBoundingClientRect(), count === 1 ? 0.5 : (index + 0.5) / IMAGE_ROWS);
	}
	const content = [...host.children].filter((child) => !child.matches("sidenote, .note-marker"));
	return pointIn(unionBox(content), top ? parseFloat(top) / 100 : 0.5);
}

function anchorOf(host, note) {
	return note.dataset.anchor ? host.querySelector(`[data-note-anchor="${CSS.escape(note.dataset.anchor)}"]`) : null;
}

function textEnd(element) {
	const range = document.createRange();
	range.selectNodeContents(element);
	const box = range.getBoundingClientRect();
	return { x: box.right, y: box.top + box.height / 2 };
}

function placeMarkers(host) {
	const notes = [...host.querySelectorAll(":scope > sidenote")];
	const anchors = notes.map((note) => anchorOf(host, note));
	notes.forEach((note, index) => note.previousElementSibling.classList.toggle("is-anchored", Boolean(anchors[index])));
	const hostBox = host.getBoundingClientRect();
	notes.forEach((note, index) => {
		const point = anchors[index] ? textEnd(anchors[index]) : notePoint(host, note, index, notes.length);
		const marker = note.previousElementSibling;
		marker.style.setProperty("--marker-x", `${point.x - hostBox.left}px`);
		marker.style.setProperty("--marker-y", `${point.y - hostBox.top}px`);
	});
}

function createCard() {
	const card = document.createElement("aside");
	card.id = CARD_ID;
	card.className = "sidenote-card";
	card.popover = "auto";
	card.setAttribute("aria-label", "Side note");
	const close = document.createElement("button");
	close.type = "button";
	close.className = "sidenote-close";
	close.setAttribute("aria-label", "Close side note");
	close.popoverTargetElement = card;
	close.popoverTargetAction = "hide";
	const body = document.createElement("div");
	body.className = "sidenote-body";
	card.append(close, body);
	document.body.append(card);
	return card;
}

function positionCard(card, marker) {
	card.style.setProperty("--card-left", `${CARD_GAP}px`);
	const markerBox = marker.getBoundingClientRect();
	const cardHeight = card.getBoundingClientRect().height;
	const below = markerBox.bottom + CARD_GAP;
	const above = markerBox.top - CARD_GAP - cardHeight;
	const lowest = window.innerHeight - CARD_GAP - cardHeight;
	const top = below <= lowest || above < CARD_GAP ? Math.min(below, lowest) : above;
	const rightmost = document.documentElement.clientWidth - CARD_GAP - card.getBoundingClientRect().width;
	card.style.setProperty("--card-top", `${Math.max(top, CARD_GAP)}px`);
	card.style.setProperty("--card-left", `${clamp(markerBox.left, CARD_GAP, rightmost)}px`);
}

function attachToLastWord(marker) {
	const text = marker.previousSibling;
	const lastWord = text?.nodeType === Node.TEXT_NODE ? text.data.match(/\S+$/) : null;
	if (!lastWord) {
		return;
	}
	const anchor = document.createElement("span");
	anchor.className = "note-anchor";
	marker.before(anchor);
	anchor.append(text.splitText(lastWord.index), marker);
}

function addMarker(note, card) {
	const marker = document.createElement("button");
	marker.type = "button";
	marker.className = "note-marker";
	marker.setAttribute("aria-label", "Side note");
	marker.setAttribute("popovertarget", CARD_ID);
	marker.setAttribute("popovertargetaction", "show");
	marker.addEventListener("click", () => {
		card.querySelector(".sidenote-body").replaceChildren(...[...note.childNodes].map((node) => node.cloneNode(true)));
		if (!card.matches(":popover-open")) {
			card.showPopover();
		}
		positionCard(card, marker);
	});
	note.before(marker);
	if (note.parentElement.tagName === "P") {
		attachToLastWord(marker);
	}
}

const hosts = [...document.querySelectorAll(NOTE_HOSTS)].filter((host) => host.querySelector(":scope > sidenote"));

if (hosts.length) {
	const card = createCard();
	hosts.forEach((host) => host.querySelectorAll(":scope > sidenote").forEach((note) => addMarker(note, card)));
	window.addEventListener("scroll", () => card.matches(":popover-open") && card.hidePopover(), { passive: true });
	const observer = new ResizeObserver((entries) => entries.forEach((entry) => placeMarkers(entry.target)));
	hosts.filter((host) => host.tagName !== "P").forEach((host) => observer.observe(host));
}
