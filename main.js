import { computer, still } from "./computer.js";
const $ = s => document.querySelector(s), root = document.documentElement;
const tr = (fr, en) => root.lang === "fr" ? fr : en;
const css = getComputedStyle($("main")), DARK = css.backgroundColor, AMBER = "#ffbf00";
const mouse = { x: 0, y: 0 };
if (!still) addEventListener("pointermove", e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; });

// ---- Top of the page: scrolling moves the camera into the screen, whose colour is the page's.
const hero = $("#hero"), intro = $("#intro");
// The page slides in over the last 40% of a screen, once the camera is inside (see #hero + main).
const moving = () => !still && !root.classList.contains("flat");
const progress = () => !moving() ? 0 : Math.min(1, Math.max(0, scrollY / (hero.offsetHeight - innerHeight * 1.4)));
function onScroll() { const o = Math.max(0, 1 - progress() * 5); intro.style.opacity = o; intro.style.visibility = o ? "" : "hidden"; $("#bar").dataset.theme = progress() > .6 ? "dark" : "light"; }
addEventListener("scroll", onScroll, { passive: true });

function title(ctx, w, h, s) {
  ctx.fillStyle = DARK; ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = Math.max(0, 1 - Math.max(0, progress() - .55) * 4);
  const lines = [[tr("Bonjour.", "Hello."), 176, AMBER, 250], [tr("Entrez, je vous", "Come in, I'll"), 70, "#c2c7d0", 400], [tr("montre mon travail.", "show you my work."), 70, "#c2c7d0", 490]];
  let left = still ? 1e3 : Math.max(0, s - .6) * 18;
  for (const [text, px, color, y] of lines) {
    if (left <= 0) break;
    ctx.font = `600 ${px}px "IBM Plex Mono", monospace`; ctx.fillStyle = color;
    const shown = text.slice(0, left); ctx.fillText(shown, 90, y);
    if (left < text.length) ctx.fillRect(98 + ctx.measureText(shown).width, y - px * .75, px * .5, px * .9);
    left -= text.length;
  }
  if (left > 0) {
    const y = 800 + (still ? 0 : Math.sin(s * 3) * 14);
    ctx.fillStyle = AMBER; ctx.font = '600 52px "IBM Plex Mono", monospace'; ctx.fillText(tr("Défilez", "Scroll"), 90, 800);
    ctx.lineWidth = 9; ctx.strokeStyle = AMBER; ctx.lineCap = ctx.lineJoin = "round";
    const x = 130 + ctx.measureText(tr("Défilez", "Scroll")).width;
    ctx.beginPath(); ctx.moveTo(x + 20, y - 50); ctx.lineTo(x + 20, y + 4); ctx.moveTo(x, y - 16); ctx.lineTo(x + 20, y + 4); ctx.lineTo(x + 40, y - 16); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
let eased = 0;
const drop = why => { console.warn(why); root.classList.add("flat"); onScroll(); };
computer($("#hero canvas"), { draw: title, frame(cam, look, k) {
  const want = still ? 0 : progress(); eased += (want - eased) * .14; if (Math.abs(want - eased) < .0005) eased = want;
  const t = k.smooth(eased, 0, .92), wide = cam.aspect > 1.05, tan = Math.tan(cam.fov * Math.PI / 360);
  const away = wide ? 1.75 : 1.0 / Math.max(cam.aspect, .42) + .1, near = Math.min(k.width / (2 * tan * cam.aspect), k.height / (2 * tan)) * .85;
  const end = k.centre.clone().addScaledVector(k.facing, near);
  const a = wide ? 1 : .6;
  cam.position.set(k.lerp(.62 * a + mouse.x * .18, end.x, t), k.lerp(k.centre.y + .3 - mouse.y * .1, end.y, t), k.lerp(k.centre.z + away, end.z, t));
  look.set(k.lerp(wide ? -.30 * Math.min(cam.aspect / 1.6, 1.2) : .02, k.centre.x, t), k.lerp(k.centre.y - (wide ? .08 : -.14), k.centre.y, t), k.centre.z);
} }).catch(drop);

// ---- JackOS: the v86 emulator draws on a hidden canvas, copied onto the second computer's screen.
const GENS = {
  "03-temple": ["03-temple.img", "2024. Il lit les fichiers d'un disque avec son propre pilote. Essayez « ls ».", "2024. It reads files from a disk with its own driver. Try “ls”.", ["ls", "clear"]],
  "08": ["08.img", "2025. Un petit système construit comme un jeu de bibliothèques. Essayez « hello ».", "2025. A small system built as a set of libraries. Try “hello”.", ["hello"]],
};
const vga = $("#vga");
let emu = null, run = 0, state = ["", ""], near = 0;
const status = (fr, en) => { state = [fr, en]; $("#vm").textContent = tr(fr, en); };
const describe = () => { const g = GENS[$("#gen").value]; $("#gendesc").textContent = tr(g[1], g[2]); $("#vm").textContent = tr(...state); };
const send = t => emu && emu.keyboard_send_text(t + "\n", 60);
const script = src => new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.append(s); });
async function gunzip(url) {
  const r = await fetch(url); if (!r.ok) throw Error(r.status);
  const buf = await r.arrayBuffer(), b = new Uint8Array(buf);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;      // the server already unzipped it
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
async function boot() {
  const me = ++run, [file, , , tries] = GENS[$("#gen").value], e = emu;
  emu = null; $("#try").replaceChildren(); $("#type").hidden = true; if (e) await e.destroy();
  status("Démarrage...", "Starting...");
  try {
    if (!window.V86) await script("vendor/v86/libv86.js");
    const buffer = await gunzip(`jackos/${file}.gz`);
    if (me !== run) return;
    vga.innerHTML = "<div></div><canvas></canvas>";
    emu = window.emu = new V86({ wasm_path: "vendor/v86/v86.wasm", bios: { url: "vendor/v86/seabios.bin" }, vga_bios: { url: "vendor/v86/vgabios.bin" },
      memory_size: 128 << 20, vga_memory_size: 8 << 20, screen: { container: vga, use_graphical_text: true }, autostart: true, hda: { buffer } });
    emu.add_listener("emulator-started", () => { if (me !== run) return; status("En marche.", "Running."); $("#type").hidden = false; });
    $("#try").replaceChildren(...tries.map(t => { const b = document.createElement("button"); b.type = "button"; b.className = "outline"; b.textContent = t; b.onclick = () => send(t); return b; }));
  } catch { if (me === run) status("Le chargement a échoué. Réessayez.", "Loading failed. Try again."); }
}
$("#gen").onchange = () => { describe(); if (emu) boot(); };
$("#boot").onclick = boot;
$("#type").onsubmit = e => { e.preventDefault(); send($("#cmd").value); $("#cmd").value = ""; };
// v86 listens on window and swallows keys: it only sees them when the 3D computer has focus.
const lab = $("#jackos canvas");
for (const t of ["keydown", "keyup", "keypress"]) document.addEventListener(t, e => { if (document.activeElement !== lab || e.key === "Tab") e.stopPropagation(); });

// The systems write in an 80-column corner: show 44 columns by 18 lines, following the last line written.
let from = 0, seen = 0;
function follow(c, rows) {
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  let y = c.height - 1;
  for (; y > 0; y--) { let x = 0; while (x < c.width && d[(y * c.width + x) * 4 + 1] < 40) x++; if (x < c.width) break; }
  from = Math.min(c.height - rows, Math.max(0, y + 20 - rows));
}
function machine(ctx, w, h, s) {
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
  const c = vga.querySelector("canvas");
  if (emu && c?.width > 0) { const rows = 18 * 16; if (s - seen > .25) { seen = s; follow(c, rows); } return ctx.drawImage(c, 0, from, 44 * 9, rows, 70, 90, w - 120, (w - 120) * .86); }
  ctx.fillStyle = AMBER; ctx.font = '600 64px "IBM Plex Mono", monospace'; ctx.fillText("JackOS", 90, 200);
  ctx.fillStyle = "#8891a4"; ctx.font = '400 46px "IBM Plex Mono", monospace'; ctx.fillText(state[0] ? tr(...state) : tr("Éteint. Cliquez sur", "Off. Press"), 90, 300);
  if (!state[0]) ctx.fillText(tr("« Démarrer ».", "“Boot”."), 90, 365);
  if (still || s % 1.1 < .6) ctx.fillRect(90, 420, 26, 46);
}
new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect();
  computer(lab, { draw: machine, frame(cam, look, k) {
    near += ((emu ? 1 : 0) - near) * (still ? 1 : .05);
    const d = k.lerp(1.25, .62, near) / Math.min(1, cam.aspect);
    cam.position.set(k.lerp(.4, .06, near) + mouse.x * .08, k.centre.y + k.lerp(.2, .05, near) - mouse.y * .05, k.centre.z + d);
    look.set(0, k.centre.y - k.lerp(.07, .01, near), k.centre.z);
  } }).catch(drop);
}, { rootMargin: "400px" }).observe(lab);
addEventListener("lang", describe); describe(); onScroll();
