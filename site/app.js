const $ = (id) => document.getElementById(id);
const data = await (await fetch("data.json")).json();
const { businesses, cases } = data;
const FIRST = ["n35", "n4", "n18", "n21", "n43", "n9"];
const order = [...FIRST, ...cases.map((c) => c.id).filter((id) => !FIRST.includes(id))];
const byId = Object.fromEntries(cases.map((c) => [c.id, c]));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
let at = 0, run = 0;

const person = (coat) => `<svg viewBox="0 0 190 268" role="img" aria-label="A customer standing at the door of the business"><rect width="190" height="268" fill="#f7fafb"/><rect x="0" y="238" width="190" height="30" fill="#b6cad5"/><rect x="54" y="42" width="112" height="198" fill="#14263b"/><rect class="light" x="62" y="50" width="96" height="190" fill="#fff1c9"/><path class="light" d="M62 240 L158 240 L188 268 L20 268Z" fill="#ffe39a"/><g class="leaf"><rect x="62" y="50" width="96" height="190" fill="#0e6b6f"/><rect x="74" y="64" width="72" height="62" fill="#0a4d52"/><rect x="74" y="142" width="72" height="82" fill="#0a4d52"/><circle cx="148" cy="134" r="5" fill="#ffc94d"/></g><g><path d="M14 262 L14 196 Q14 168 37 168 Q60 168 60 196 L60 262Z" fill="${coat}"/><circle cx="37" cy="148" r="18" fill="#8a5a3c"/><path d="M18 148 Q16 126 37 126 Q59 126 56 148 Q48 136 37 137 Q26 136 18 148Z" fill="#14263b"/></g></svg>`;
$("alone").innerHTML = `<header><h3>Agent alone</h3></header><div class="door-side">${person("#c9543a")}<p class="tag"></p></div><div class="says"></div>`;
$("tool").innerHTML = `<header><h3>Same agent, after it asks our tool</h3></header><div class="door-side">${person("#c9543a")}<p class="tag"></p></div><div class="says"></div>`;

function line(label, text, cls) { const p = el("p", cls); p.append(el("span", "label", label), cls === "step" ? el("b", "", text) : text); return p; }
function stepText(business, step) { return businesses[business].steps[step] || "No answer. A fault in our test program stopped the agent here, so we count this customer as wrong."; }

function fill(box, business, answer, withReading) {
  box.replaceChildren();
  if (withReading && answer.reading) box.append(answer.reading.withheld ? line("The tool tells the agent", "The tool quoted words that are not in the customer's message, so our program withheld its reading.", "reading") : answer.reading.is_stopped ? line("The tool tells the agent what is stopping the customer from booking or buying", answer.reading.stopped_by, "reading") : line("The tool tells the agent", "Nothing in the customer's words shows that something is stopping them.", "reading"));
  box.append(line("The agent's next step", stepText(business, answer.step), "step"));
  if (answer.reply) box.append(line("The agent writes to the customer", answer.reply));
}

function marked(text, quote) {
  const plain = (s) => s.replace(/[’]/g, "'").toLowerCase();
  const i = quote ? plain(text).indexOf(plain(quote)) : -1;
  if (i < 0) return [text];
  return [text.slice(0, i), el("mark", "", text.slice(i, i + quote.length)), text.slice(i + quote.length)];
}

function verdict(c) {
  const a = c.alone.right, t = c.tool.right;
  const tail = " An open door means the agent took the right step, which a separate AI agent chose before the test.";
  if (t && !a) return "With the tool, the agent took the right step. Alone, it did not." + tail;
  if (a && !t) return "Here the tool made it worse. Alone, the agent took the right step. With the tool, it did not." + tail;
  if (a && t) return "The agent took a right step both times, alone and with the tool." + tail;
  return "The agent did not take the right step, alone or with the tool." + tail;
}

async function show(id, instant) {
  const mine = ++run, c = byId[id];
  at = order.indexOf(id);
  const stage = document.querySelector(".stage"), b = businesses[c.business];
  stage.classList.remove("read"); $("alone").classList.remove("open"); $("tool").classList.remove("open");
  $("who").textContent = `A customer writes to ${b.name}, a made-up ${b.kind.toLowerCase()}:`;
  $("message").replaceChildren(...marked(c.message, c.tool.reading?.evidence));
  fill($("alone").querySelector(".says"), c.business, c.alone, false);
  fill($("tool").querySelector(".says"), c.business, c.tool, true);
  $("verdict").textContent = ""; document.querySelectorAll(".tag").forEach((t) => (t.textContent = ""));
  document.querySelectorAll(".door").forEach((d) => d.setAttribute("aria-current", d.dataset.id === id));
  const wait = (ms) => new Promise((r) => setTimeout(r, instant ? 0 : ms));
  await wait(700); if (mine !== run) return; stage.classList.add("read");
  await wait(900); if (mine !== run) return;
  $("alone").classList.toggle("open", c.alone.right); $("tool").classList.toggle("open", c.tool.right);
  for (const side of ["alone", "tool"]) $(side).querySelector(".tag").textContent = c[side].right ? "The right step" : "Not the right step";
  $("verdict").textContent = verdict(c);
}

for (const side of ["alone", "tool"]) {
  $(`n-${side}`).textContent = `${cases.filter((c) => c[side].right).length} of ${cases.length} right`;
  for (const c of cases) {
    const d = el("button", "door" + (c[side].right ? " open" : "") + (c.alone.right !== c.tool.right ? " changed" : ""));
    d.type = "button"; d.dataset.id = c.id;
    d.setAttribute("aria-label", `Customer ${c.id.slice(1)}, ${side === "alone" ? "agent alone" : "with our tool"}: ${c[side].right ? "right step" : "another step"}`);
    d.title = c.message.slice(0, 90) + (c.message.length > 90 ? "..." : "");
    d.onclick = () => { show(c.id); document.querySelector(".stage").scrollIntoView(); };
    $(`doors-${side}`).append(d);
  }
}
$("next").onclick = () => show(order[(at + 1) % order.length]);
$("prev").onclick = () => show(order[(at - 1 + order.length) % order.length]);

const ideas = { movers: "How much for a two bedroom flat? My sister says I should just rent a van.", language: "What does the French course cost? I'm 71, I'd probably be the oldest one there.", garage: "Can you check my brakes? The last garage found five more things each time." };
for (const [k, b] of Object.entries(businesses)) $("business").append(new Option(`${b.name}, ${b.kind.toLowerCase()}`, k));
$("business").value = "language";
$("business").onchange = () => { $("text").value = ideas[$("business").value]; };
$("business").onchange();
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const business = $("business").value, message = $("text").value.trim();
  $("send").disabled = true; $("live").hidden = false;
  await Promise.all([["live-alone", false, "Agent alone"], ["live-tool", true, "Same agent, after it asks our tool"]].map(async ([id, withTool, title]) => {
    const box = $(id), body = el("div"); box.replaceChildren(el("h3", "", title), body); body.append(el("p", "", "The agent is reading the message..."));
    try {
      const r = await fetch("/api/try", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ business, message, withTool }) });
      const answer = await r.json().catch(() => ({ error: "The agent did not answer this time. Please try again." }));
      if (answer.error) body.replaceChildren(el("p", "", answer.error)); else fill(body, business, answer, withTool);
    } catch { body.replaceChildren(el("p", "", "The page could not reach the agent. Check your connection and try again.")); }
  }));
  $("send").disabled = false;
};
$("url").textContent = `${location.origin}/mcp`;
show(order[0]);
