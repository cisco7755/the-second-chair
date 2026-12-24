// Shows a video's words, ready to copy. They arrive in the address after the "#",
// a part browsers never send to a website, so nothing reaches or stays on a server.
"use strict";

const $ = (id) => document.getElementById(id);
const make = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text });

/** The address's words: JSON, deflated, in base64url. */
async function read(hash) {
  const bytes = Uint8Array.from(atob(hash.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const { platform, title, parts } = JSON.parse(await new Response(stream).text());
  if (!Array.isArray(parts)) throw new Error("No words");
  return { platform: String(platform), title: String(title), parts: parts.map(({ name, hint, text }) => ({ name: String(name), hint: String(hint), text: String(text) })) };
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* the older way */ }
  const area = make("textarea", "", ""); area.value = text; area.readOnly = true;
  document.body.append(area); area.select(); area.setSelectionRange(0, text.length);
  const copied = document.execCommand("copy"); area.remove();
  return copied;
}

function card({ name, hint, text }) {
  const box = make("section", "part", "");
  const button = make("button", "", `Copy ${name.toLowerCase()}`); button.type = "button";
  button.addEventListener("click", async () => {
    const copied = await copy(text);
    button.className = copied ? "done" : "";
    button.textContent = copied ? "Copied ✓ Tap to copy again" : "Press and hold the words to copy them";
  });
  box.append(make("h2", "", name), make("p", "hint", hint), make("p", "words", text), button);
  return box;
}

async function show() {
  const hash = location.hash.slice(1);
  if (hash === "") return;
  try {
    const { platform, title, parts } = await read(hash);
    $("where").textContent = `Ready to post on ${platform}`;
    $("title").textContent = title;
    $("message").textContent = "";
    $("parts").replaceChildren(...parts.map(card));
  } catch {
    $("message").textContent = "DecompressionStream" in window ? "This code could not be read in full. Scan it again from the studio." : "This phone's browser is too old for this page. Update it, then scan again.";
  }
}
window.addEventListener("hashchange", () => { void show(); });
void show();
