// ---------- Elements ----------
const snowCanvas = document.getElementById("snow");
const treeWrap = document.getElementById("treeWrap");
const treeSvg = document.getElementById("tree");
const lightsLayer = document.getElementById("lights");
const ornamentsLayer = document.getElementById("ornaments");
const tray = document.getElementById("tray");
const countdownEl = document.getElementById("countdown");
const countEl = document.getElementById("count");
const lightsBtn = document.getElementById("lightsBtn");
const shareBtn = document.getElementById("shareBtn");
const toastEl = document.getElementById("toast");

const writeModal = document.getElementById("writeModal");
const writeForm = document.getElementById("writeForm");
const nameInput = document.getElementById("nameInput");
const messageInput = document.getElementById("messageInput");
const charCountEl = document.getElementById("charCount");
const writeErrorEl = document.getElementById("writeError");
const cancelBtn = document.getElementById("cancelBtn");
const hangBtn = document.getElementById("hangBtn");

const readModal = document.getElementById("readModal");
const readOrnamentEl = document.getElementById("readOrnament");
const readFromEl = document.getElementById("readFrom");
const readMessageEl = document.getElementById("readMessage");
const readDateEl = document.getElementById("readDate");
const closeReadBtn = document.getElementById("closeReadBtn");

// ---------- Tree shape ----------
const VIEW_W = 400;
const VIEW_H = 500;

const LAYERS = [
  [[200, 40], [110, 190], [290, 190]],
  [[200, 110], [80, 300], [320, 300]],
  [[200, 200], [50, 420], [350, 420]]
];
const LAYER_COLORS = ["#2f8f5b", "#287a4e", "#226b44"];
const TRUNK = { x: 178, y: 418, w: 44, h: 50 };

// ---------- Ornament types ----------
const TYPES = {
  red:   { label: "Red bauble",  ball: "#e0483e" },
  gold:  { label: "Gold bauble", ball: "#f2b544" },
  blue:  { label: "Blue bauble", ball: "#4c8fe0" },
  bell:  { label: "Bell",        emoji: "🔔" },
  candy: { label: "Candy",       emoji: "🍭" },
  gift:  { label: "Gift",        emoji: "🎁" },
  flake: { label: "Snowflake",   emoji: "❄️" }
};
const TYPE_KEYS = Object.keys(TYPES);

// ---------- State ----------
let ornaments = [];
let lightsOn = localStorage.getItem("tree-lights") === "1";
let drag = null;
let pending = null;
let justHungId = null;

// ---------- Christmas timing (IST) ----------
const IST_OFFSET = 5.5 * 60 * 60 * 1000;

function christmasFor(date) {
  const year = new Date(date.getTime() + IST_OFFSET).getUTCFullYear();
  return new Date(Date.UTC(year, 11, 25) - IST_OFFSET);
}

function updateCountdown() {
  const now = new Date();
  const opens = christmasFor(now);
  const left = opens - now;

  if (left <= 0) {
    countdownEl.textContent = "🎄 Merry Christmas! Click any ornament to read it.";
    return;
  }
  const days = Math.floor(left / 86400000);
  const hours = Math.floor(left / 3600000) % 24;
  const mins = Math.floor(left / 60000) % 60;
  countdownEl.textContent = `🔒 Messages open in ${days}d ${hours}h ${mins}m`;
}

// ---------- Talking to Supabase ----------
const online = Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);

function headers(extra = {}) {
  const h = { apikey: CONFIG.supabaseAnonKey, ...extra };
  if (CONFIG.supabaseAnonKey.startsWith("eyJ")) h.Authorization = `Bearer ${CONFIG.supabaseAnonKey}`;
  return h;
}

async function fetchOrnaments() {
  if (!online) return demoFetch();

  const url = `${CONFIG.supabaseUrl}/rest/v1/tree_ornaments` +
    "?select=id,type,x,y,name,message,is_open,created_at&order=created_at.desc&limit=400";
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) throw new Error(`Error ${res.status}`);
  const list = await res.json();
  return list.reverse();
}

async function sendOrnament(o) {
  if (!online) return demoSend(o);

  const res = await fetch(`${CONFIG.supabaseUrl}/rest/v1/ornaments`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json", Prefer: "return=minimal" }),
    body: JSON.stringify(o)
  });
  if (!res.ok) {
    const text = await res.text();
    let message = text;
    try { message = JSON.parse(text).message || text; } catch (e) {}
    throw new Error(`Error ${res.status}: ${message}`);
  }
}

// ---------- Demo mode ----------
function demoLoad() {
  try { return JSON.parse(localStorage.getItem("tree-demo")) || []; } catch (e) { return []; }
}

function demoFetch() {
  return demoLoad().map(o => {
    const open = new Date() >= christmasFor(new Date(o.created_at));
    return { ...o, is_open: open, message: open ? o.message : null };
  });
}

function demoSend(o) {
  const all = demoLoad();
  all.push({ ...o, id: Date.now(), created_at: new Date().toISOString() });
  localStorage.setItem("tree-demo", JSON.stringify(all));
}

// ---------- Drawing the tree ----------
function drawTree() {
  const ns = "http://www.w3.org/2000/svg";
  treeSvg.innerHTML = "";

  const ground = document.createElementNS(ns, "ellipse");
  ground.setAttribute("cx", 200);
  ground.setAttribute("cy", 472);
  ground.setAttribute("rx", 175);
  ground.setAttribute("ry", 20);
  ground.setAttribute("fill", "#e9f0f7");
  treeSvg.appendChild(ground);

  const trunk = document.createElementNS(ns, "rect");
  trunk.setAttribute("x", TRUNK.x);
  trunk.setAttribute("y", TRUNK.y);
  trunk.setAttribute("width", TRUNK.w);
  trunk.setAttribute("height", TRUNK.h);
  trunk.setAttribute("fill", "#7a4b2a");
  treeSvg.appendChild(trunk);

  for (let i = LAYERS.length - 1; i >= 0; i--) {
    const poly = document.createElementNS(ns, "polygon");
    poly.setAttribute("points", LAYERS[i].map(p => p.join(",")).join(" "));
    poly.setAttribute("fill", LAYER_COLORS[i]);
    poly.setAttribute("stroke", LAYER_COLORS[i]);
    poly.setAttribute("stroke-width", 10);
    poly.setAttribute("stroke-linejoin", "round");
    treeSvg.appendChild(poly);
  }

  for (const gift of PRESENTS) drawPresent(gift);
}

// ---------- Presents under the tree ----------
const PRESENTS = [
  { x: 70,  bottom: 474, w: 48, h: 36, box: "#e0483e", ribbon: "#f2b544" },
  { x: 116, bottom: 470, w: 34, h: 40, box: "#4c8fe0", ribbon: "#fbf7ef" },
  { x: 236, bottom: 472, w: 40, h: 30, box: "#9b59d0", ribbon: "#f2b544" },
  { x: 274, bottom: 476, w: 54, h: 42, box: "#f2b544", ribbon: "#e0483e" },
  { x: 146, bottom: 484, w: 30, h: 22, box: "#2fb56b", ribbon: "#fbf7ef" },
  { x: 214, bottom: 486, w: 26, h: 20, box: "#ff7ab8", ribbon: "#fbf7ef" }
];

function drawPresent({ x, bottom, w, h, box, ribbon }) {
  const ns = "http://www.w3.org/2000/svg";
  const g = document.createElementNS(ns, "g");
  const top = bottom - h;
  const lidH = Math.max(6, h * 0.2);
  const band = Math.max(5, w * 0.16);
  const cx = x + w / 2;

  const shape = (tag, attrs) => {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    g.appendChild(el);
  };

  shape("rect", { x, y: top, width: w, height: h, fill: box });
  shape("rect", { x: x - 3, y: top - lidH + 2, width: w + 6, height: lidH, fill: box, rx: 1.5 });
  shape("rect", { x: x - 3, y: top - lidH + 2, width: w + 6, height: lidH, fill: "rgba(0,0,0,0.12)", rx: 1.5 });
  shape("rect", { x: cx - band / 2, y: top - lidH + 2, width: band, height: h + lidH - 2, fill: ribbon });
  shape("rect", { x, y: top + h * 0.45, width: w, height: band * 0.8, fill: ribbon });

  const bow = Math.max(6, w * 0.2);
  const bowY = top - lidH + 1;
  shape("ellipse", { cx: cx - bow * 0.6, cy: bowY - bow * 0.35, rx: bow * 0.6, ry: bow * 0.38, fill: ribbon, transform: `rotate(-25 ${cx - bow * 0.6} ${bowY - bow * 0.35})` });
  shape("ellipse", { cx: cx + bow * 0.6, cy: bowY - bow * 0.35, rx: bow * 0.6, ry: bow * 0.38, fill: ribbon, transform: `rotate(25 ${cx + bow * 0.6} ${bowY - bow * 0.35})` });
  shape("circle", { cx, cy: bowY - bow * 0.15, r: bow * 0.28, fill: ribbon });

  treeSvg.appendChild(g);
}

// ---------- Is a point on the tree? ----------
function pointInTriangle(p, a, b, c) {
  const side = (p1, p2, p3) =>
    (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const d1 = side(p, a, b);
  const d2 = side(p, b, c);
  const d3 = side(p, c, a);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

function insideTree(x, y) {
  return LAYERS.some(([a, b, c]) => pointInTriangle([x, y], a, b, c));
}

function clientToTree(clientX, clientY) {
  const rect = treeWrap.getBoundingClientRect();
  return {
    x: (clientX - rect.left) / rect.width * VIEW_W,
    y: (clientY - rect.top) / rect.height * VIEW_H
  };
}

// ---------- Lights ----------
function makeLights() {
  const colors = ["#ff5a5a", "#ffd34d", "#5ad1ff", "#9dff6a"];
  const points = [];
  let tries = 0;
  lightsLayer.innerHTML = "";

  while (points.length < 90 && tries < 5000) {
    tries++;
    const x = 50 + Math.random() * 300;
    const y = 70 + Math.random() * 345;

    const awayFromEdges =
      insideTree(x, y) && insideTree(x - 10, y) && insideTree(x + 10, y) && insideTree(x, y - 8);
    const tooClose = points.some(p => Math.hypot(p.x - x, p.y - y) < 18);
    if (!awayFromEdges || tooClose) continue;

    points.push({ x, y });
  }

  for (const p of points) {
    const bulb = document.createElement("span");
    bulb.className = "light";
    bulb.style.left = `${p.x / VIEW_W * 100}%`;
    bulb.style.top = `${p.y / VIEW_H * 100}%`;
    bulb.style.setProperty("--color", colors[Math.floor(Math.random() * colors.length)]);
    bulb.style.setProperty("--delay", `${(Math.random() * 1.5).toFixed(2)}s`);
    lightsLayer.appendChild(bulb);
  }
}

function setLights(on) {
  lightsOn = on;
  treeWrap.classList.toggle("lit", on);
  lightsBtn.classList.toggle("active", on);
  localStorage.setItem("tree-lights", on ? "1" : "0");
}

// ---------- Making an ornament element ----------
function makeOrnament(type) {
  const info = TYPES[type];
  const el = document.createElement("div");
  el.className = `orn ${type}`;

  if (info.ball) {
    const ball = document.createElement("span");
    ball.className = "ball";
    ball.style.setProperty("--ball", info.ball);
    el.appendChild(ball);
  } else {
    el.textContent = info.emoji;
  }
  return el;
}

// ---------- Showing the ornaments on the tree ----------
function isValid(o) {
  return o && TYPES[o.type] && Number.isFinite(o.x) && Number.isFinite(o.y) && insideTree(o.x, o.y);
}

function render() {
  ornamentsLayer.innerHTML = "";
  const shown = ornaments.filter(isValid);

  for (const o of shown) {
    const el = makeOrnament(o.type);
    el.classList.add("placed");
    if (!o.is_open) el.classList.add("sealed");
    if (o.id === justHungId) el.classList.add("swing");
    el.style.left = `${o.x / VIEW_W * 100}%`;
    el.style.top = `${o.y / VIEW_H * 100}%`;
    el.title = `From ${o.name}`;
    el.addEventListener("click", () => openRead(o));
    ornamentsLayer.appendChild(el);
  }

  if (pending) {
    const el = makeOrnament(pending.type);
    el.classList.add("placed", "pending");
    el.style.left = `${pending.x / VIEW_W * 100}%`;
    el.style.top = `${pending.y / VIEW_H * 100}%`;
    ornamentsLayer.appendChild(el);
  }

  countEl.textContent = `${shown.length} ornament${shown.length === 1 ? "" : "s"}`;
}

async function refresh() {
  try {
    ornaments = await fetchOrnaments();
    render();
  } catch (e) {
    console.error(e);
    showToast("Couldn't load the tree. Check your connection.");
  }
}

// ---------- The tray ----------
function buildTray() {
  for (const type of TYPE_KEYS) {
    const item = document.createElement("button");
    item.className = "tray-item";
    item.title = TYPES[type].label;
    item.setAttribute("aria-label", TYPES[type].label);
    item.appendChild(makeOrnament(type));
    item.addEventListener("pointerdown", (e) => startDrag(type, e, item));
    tray.appendChild(item);
  }
}

// ---------- Dragging ----------
function startDrag(type, e, fromItem) {
  if (pending) return;
  e.preventDefault();
  const ghost = makeOrnament(type);
  ghost.classList.add("ghost");
  const size = treeWrap.getBoundingClientRect().width * 0.08;
  ghost.style.setProperty("--size", `${size}px`);
  document.body.appendChild(ghost);

  drag = { type, ghost, fromItem };
  moveGhost(e);

  window.addEventListener("pointermove", moveGhost);
  window.addEventListener("pointerup", endDrag, { once: true });
  window.addEventListener("pointercancel", endDrag, { once: true });
}

function moveGhost(e) {
  if (!drag) return;
  drag.ghost.style.left = `${e.clientX}px`;
  drag.ghost.style.top = `${e.clientY}px`;
  const p = clientToTree(e.clientX, e.clientY);
  drag.ghost.classList.toggle("over", insideTree(p.x, p.y));
}

function endDrag(e) {
  if (!drag) return;
  window.removeEventListener("pointermove", moveGhost);
  window.removeEventListener("pointerup", endDrag);
  window.removeEventListener("pointercancel", endDrag);

  const { type, ghost, fromItem } = drag;
  drag = null;
  const p = clientToTree(e.clientX, e.clientY);

  if (insideTree(p.x, p.y)) {
    ghost.remove();
    pending = { type, x: Math.round(p.x), y: Math.round(p.y) };
    render();
    openWrite();
    return;
  }

  const r = fromItem.getBoundingClientRect();
  ghost.animate(
    [
      { left: ghost.style.left, top: ghost.style.top },
      { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px`, opacity: 0.2 }
    ],
    { duration: 250, easing: "ease-in" }
  ).finished.then(() => ghost.remove());
}

// ---------- Writing a message ----------
function openWrite() {
  nameInput.value = localStorage.getItem("tree-name") || "";
  messageInput.value = "";
  writeErrorEl.textContent = "";
  updateCharCount();
  writeModal.hidden = false;
  (nameInput.value ? messageInput : nameInput).focus();
}

function closeWrite() {
  writeModal.hidden = true;
  pending = null;
  render();
}

function updateCharCount() {
  charCountEl.textContent = `${messageInput.value.length} / ${CONFIG.maxMessage}`;
}

writeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  const message = messageInput.value.trim();

  if (!name || !message) {
    writeErrorEl.textContent = "Please write your name and a message.";
    return;
  }

  hangBtn.disabled = true;
  hangBtn.textContent = "Hanging...";
  writeErrorEl.textContent = "";

  try {
    await sendOrnament({
      type: pending.type,
      x: pending.x,
      y: pending.y,
      name: name.slice(0, CONFIG.maxName),
      message: message.slice(0, CONFIG.maxMessage)
    });
    localStorage.setItem("tree-name", name);
    writeModal.hidden = true;
    pending = null;
    await refresh();
    const mine = ornaments[ornaments.length - 1];
    if (mine) {
      justHungId = mine.id;
      render();
      justHungId = null;
    }
    showToast("Hung! It opens on Christmas 🎁");
  } catch (err) {
    console.error(err);
    writeErrorEl.textContent = `Couldn't hang it. ${err.message}`;
  } finally {
    hangBtn.disabled = false;
    hangBtn.textContent = "Hang it 🎄";
  }
});

messageInput.addEventListener("input", updateCharCount);
cancelBtn.addEventListener("click", closeWrite);

// ---------- Reading a message ----------
function openRead(o) {
  readOrnamentEl.innerHTML = "";
  readOrnamentEl.appendChild(makeOrnament(o.type));
  readFromEl.textContent = `From ${o.name}`;

  if (o.is_open) {
    readMessageEl.textContent = o.message;
    readMessageEl.classList.remove("locked");
  } else {
    readMessageEl.textContent = "🔒 This message is sealed until Christmas.";
    readMessageEl.classList.add("locked");
  }

  const when = new Date(o.created_at);
  readDateEl.textContent = `Hung on ${when.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
  readModal.hidden = false;
  closeReadBtn.focus();
}

closeReadBtn.addEventListener("click", () => { readModal.hidden = true; });

// ---------- Closing pop-ups ----------
for (const modal of [writeModal, readModal]) {
  modal.addEventListener("click", (e) => {
    if (e.target !== modal) return;
    if (modal === writeModal) closeWrite();
    else readModal.hidden = true;
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!writeModal.hidden) closeWrite();
  if (!readModal.hidden) readModal.hidden = true;
});

// ---------- Toast ----------
let toastTimer;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2500);
}

// ---------- Buttons ----------
lightsBtn.addEventListener("click", () => setLights(!lightsOn));

shareBtn.addEventListener("click", async () => {
  const url = `${location.origin}${location.pathname}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast("Link copied! Invite people to hang one 🎄");
  } catch (e) {
    showToast("Copy the link from the address bar 🔗");
  }
});

// ---------- Snow ----------
const ctx = snowCanvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let flakes = [];

function resizeSnow() {
  const dpr = window.devicePixelRatio || 1;
  snowCanvas.width = innerWidth * dpr;
  snowCanvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const count = Math.round(innerWidth * innerHeight / 9000);
  flakes = Array.from({ length: count }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    r: 1 + Math.random() * 2.5,
    speed: 0.3 + Math.random() * 0.9,
    drift: Math.random() * Math.PI * 2
  }));
}

function drawSnow() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";

  for (const f of flakes) {
    if (!reduceMotion) {
      f.y += f.speed;
      f.drift += 0.01;
      f.x += Math.sin(f.drift) * 0.4;
      if (f.y > innerHeight + 5) {
        f.y = -5;
        f.x = Math.random() * innerWidth;
      }
    }
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!reduceMotion) requestAnimationFrame(drawSnow);
}

window.addEventListener("resize", () => {
  resizeSnow();
  if (reduceMotion) drawSnow();
});

// ---------- Start ----------
drawTree();
makeLights();
buildTray();
setLights(lightsOn);
updateCountdown();
setInterval(updateCountdown, 30000);
refresh();
setInterval(() => { if (!document.hidden && !pending) refresh(); }, 30000);
resizeSnow();
drawSnow();
if (!online) showToast("Demo mode: add your Supabase keys in config.js");