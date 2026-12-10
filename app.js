// À remplir : une ligne vide n'apparaît pas sur le site.
const CONTACT = { email: "", linkedin: "" };

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, small = matchMedia("(max-width: 800px)");
const tr = (fr, en) => root.lang === "fr" ? fr : en;
let top_ = 10;

// ---- Windows
const wins = $$("#desktop > .window"), tasks = {};
function focus(w) {
  wins.forEach(x => { $(".title-bar", x).classList.toggle("inactive", x !== w); tasks[x.id]?.classList.toggle("active", x === w); });
  if (w) w.style.zIndex = ++top_;
}
const topmost = () => wins.filter(w => !w.hidden).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
function show(w) {
  if (!tasks[w.id]) {
    const b = tasks[w.id] = document.createElement("button");
    b.innerHTML = $(".title-bar-text", w).innerHTML;
    b.onclick = () => w.hidden || topmost() !== w ? show(w) : minimize(w);
    $("#tasks").append(b);
  }
  w.hidden = false; focus(w);
}
function minimize(w) { w.hidden = true; focus(topmost()); }
function close(w) {
  w.hidden = true; tasks[w.id]?.remove(); delete tasks[w.id];
  if (w.id === "w-jackos") powerOff();
  if (location.hash.slice(1).split("/")[0] === w.id.slice(2)) history.replaceState(null, "", location.pathname);
  focus(topmost());
}
function route(hash) {
  const [name, item] = hash.replace("#", "").split("/"), w = document.getElementById("w-" + name);
  if (!w) return false;
  show(w);
  if (item && document.getElementById("p-" + item)) {
    $$("#detail article").forEach(a => a.hidden = a.id !== "p-" + item);
    $("#detail").scrollTop = 0;
  }
  return true;
}
function open_(hash) { $("#start").hidden = true; $("#startbtn").setAttribute("aria-expanded", "false"); if (location.hash !== hash) history.pushState(null, "", hash); route(hash); }
onpopstate = () => route(location.hash);
document.addEventListener("click", e => {
  const t = e.target.closest("[data-open], a[href^='#']");
  if (t) { e.preventDefault(); if (!t.closest("[role=tab]")) open_(t.dataset.open ? "#" + t.dataset.open : t.getAttribute("href")); }
  if (!e.target.closest("#start, #startbtn")) { $("#start").hidden = true; $("#startbtn").setAttribute("aria-expanded", "false"); }
});
wins.forEach(w => {
  w.addEventListener("pointerdown", () => focus(w));
  const [min, max, x] = $$(".title-bar-controls button", w), bar = $(".title-bar", w);
  const toggleMax = () => max.setAttribute("aria-label", w.classList.toggle("max") ? "Restore" : "Maximize");
  min.onclick = () => minimize(w); max.onclick = toggleMax; x.onclick = () => close(w);
  bar.ondblclick = e => e.target.closest("button") || toggleMax();
  bar.onpointerdown = e => {
    if (e.target.closest("button") || w.classList.contains("max") || small.matches) return;
    const z = +getComputedStyle($("#desktop")).zoom || 1, c = getComputedStyle(w), x0 = parseFloat(c.left), y0 = parseFloat(c.top), px = e.clientX, py = e.clientY;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = m => { w.style.left = x0 + (m.clientX - px) / z + "px"; w.style.top = Math.max(0, y0 + (m.clientY - py) / z) + "px"; };
    bar.onpointerup = bar.onpointercancel = () => bar.onpointermove = null;
  };
});
$$("[role=tab]").forEach(t => t.onclick = () => $$("[role=tab]").forEach(o => {
  o.setAttribute("aria-selected", o === t); document.getElementById(o.getAttribute("aria-controls")).hidden = o !== t;
}));

// ---- Taskbar
$("#startbtn").onclick = () => { const s = $("#start"); s.hidden = !s.hidden; $("#startbtn").setAttribute("aria-expanded", !s.hidden); };
const tick = () => $("#clock").textContent = new Date().toLocaleTimeString(root.lang, { hour: "2-digit", minute: "2-digit" });
function setLang(l) {
  root.lang = l; $("#lang").textContent = l.toUpperCase();
  $("#lang").setAttribute("aria-label", l === "fr" ? "Switch to English" : "Passer en français");
  document.title = tr("Hugo Marrassé, ingénieur backend et systèmes", "Hugo Marrassé, backend and systems engineer");
  try { localStorage.lang = l; } catch {}
  tick(); describe(); filter();
}
$("#lang").onclick = () => setLang(root.lang === "fr" ? "en" : "fr");
setInterval(tick, 5000);
for (const [k, label, url] of [["email", "E-mail", "mailto:"], ["linkedin", "LinkedIn", ""]]) if (CONTACT[k]) {
  const li = document.createElement("li"), a = li.appendChild(document.createElement("a"));
  a.href = url + CONTACT[k]; a.textContent = `${label} : ${CONTACT[k]}`; $("#contacts").prepend(li);
}

// ---- Project list
const plain = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function filter() {
  const words = plain($("#q").value).split(/\s+/), rows = $$("#list tbody tr");
  rows.forEach(r => r.hidden = !words.every(w => plain(r.textContent).includes(w)));
  const n = rows.filter(r => !r.hidden).length;
  $("#found").textContent = tr(`${n} projet${n > 1 ? "s" : ""}`, `${n} project${n === 1 ? "" : "s"}`);
}
$("#q").oninput = filter;

// ---- JackOS, in the v86 emulator. Disk images are gzipped: 2 MB for all of them.
const GENS = {
  "01": ["01.iso", "Interface graphique, souris, clavier et fichiers en mémoire. Projet d'équipe.", "Graphical shell, mouse, keyboard and in-memory files. Team project.", ["mkdir docs", "ls", "pwd"]],
  "02": ["02.img", "Mon premier secteur de boot écrit à la main. Il affiche un message et s'arrête là.", "My first hand-written boot sector. It prints a message and stops there.", []],
  "03-temple": ["03-temple.img", "Un shell qui lit un volume FAT32 avec son propre pilote de disque.", "A shell reading a FAT32 volume through its own disk driver.", ["ls", "clear"]],
  "08": ["08.img", "Pilotes et libc en bibliothèques, avec un petit shell.", "Drivers and libc as libraries, with a small shell.", ["hello"]],
  "09": ["09.img", "Chargeur en deux étapes : il vérifie le noyau ELF puis lui passe la main.", "Two-stage loader: it checks the ELF kernel, then hands over.", []],
  "10": [null, "Noyau 64 bits lancé par UEFI. L'émulateur ne sait pas le faire : voici une capture prise dans QEMU.", "64-bit kernel started by UEFI. The emulator cannot run it: this is a QEMU screenshot.", []],
};
let emu = null, run = 0;
const status = (fr, en) => $("#vm").textContent = tr(fr, en);
function describe() { const g = GENS[$("#gen").value]; $("#gendesc").textContent = tr(g[1], g[2]); }
async function powerOff() { run++; const e = emu; emu = null; $("#try").replaceChildren(); $("#screen").replaceChildren(); status("Éteint", "Off"); if (e) await e.destroy(); }
const send = t => emu && emu.keyboard_send_text(t + "\n", 60);
const script = src => new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.append(s); });
async function gunzip(url) {
  const r = await fetch(url); if (!r.ok) throw Error(r.status);
  const buf = await r.arrayBuffer(), b = new Uint8Array(buf);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;      // the server already unzipped it
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
async function boot() {
  await powerOff();
  const me = run, id = $("#gen").value, [file, , , tries] = GENS[id];
  if (!file) { const i = new Image(); i.src = "jackos/10.png"; i.alt = "JackOS kernel: hello from 64-bit"; $("#screen").append(i); return status("Capture d'écran", "Screenshot"); }
  status("Chargement...", "Loading...");
  try {
    if (!window.V86) await script("vendor/v86/libv86.js");
    const buffer = await gunzip(`jackos/${file}.gz`);
    if (me !== run) return;
    $("#screen").innerHTML = '<div></div><canvas style="display:none"></canvas>';
    const cd = file.endsWith(".iso");
    emu = window.emu = new V86({ wasm_path: "vendor/v86/v86.wasm", bios: { url: "vendor/v86/seabios.bin" }, vga_bios: { url: "vendor/v86/vgabios.bin" },
      memory_size: 128 << 20, vga_memory_size: 8 << 20, screen_container: $("#screen"), autostart: true, boot_order: cd ? 0x123 : 0x132, [cd ? "cdrom" : "hda"]: { buffer } });
    emu.add_listener("emulator-started", () => me === run && status("En marche. Cliquez sur l'écran pour taper (clavier US).", "Running. Click the screen to type (US layout)."));
    $("#try").replaceChildren(...tries.map(t => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => send(t); return b; }));
  } catch { if (me === run) status("Le chargement a échoué. Réessayez.", "Loading failed. Try again."); }
}
$("#gen").onchange = describe; $("#boot").onclick = boot;
$("#type").onsubmit = e => { e.preventDefault(); send($("#cmd").value); $("#cmd").value = ""; };
$("#stage").onclick = () => $("#screen").focus({ preventScroll: true });
// v86 listens on window and swallows keys: it only sees them when its screen has focus.
for (const t of ["keydown", "keyup", "keypress"]) document.addEventListener(t, e => { if (document.activeElement !== $("#screen")) e.stopPropagation(); });

// ---- Start
let lang = navigator.language?.startsWith("fr") ? "fr" : "en";
try { lang = localStorage.lang || lang; } catch {}
setLang(lang);
if (!small.matches) route("#projets");
route("#accueil");
if (location.hash) route(location.hash);
