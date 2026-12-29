import "./sidenotes.js";
import "./tables.js";

const WORDS_PER_MINUTE = 200;

const wordCount = document.querySelector(".doc-body").textContent.trim().split(/\s+/).length;
document.querySelector(".post-length").textContent = `${Math.ceil(wordCount / WORDS_PER_MINUTE)} min read`;
