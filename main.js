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

onScroll();
