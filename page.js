// Shared by both pages: language and contact details.
(() => {
  const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  function setLang(l) {
    root.lang = l; $("#lang").textContent = l === "fr" ? "English" : "Français";
    document.title = document.body.dataset[l === "fr" ? "titleFr" : "titleEn"];
    try { localStorage.lang = l; } catch {}
    $$("[data-info]").forEach(r => { const v = CONTACT[r.dataset.info][l === "fr" ? 0 : 1]; r.hidden = !v; r.lastElementChild.textContent = v; });
    dispatchEvent(new Event("lang"));
  }
  $("#lang").onclick = e => { e.preventDefault(); setLang(root.lang === "fr" ? "en" : "fr"); };
  if (CONTACT.cv) $$("[data-cv]").forEach(a => { a.href = CONTACT.cv; a.hidden = false; });
  if ($("#contacts")) for (const [k, url] of [["linkedin", ""], ["email", "mailto:"]]) if (CONTACT[k]) {
    const a = document.createElement("a"); a.role = "button"; a.href = url + CONTACT[k]; a.textContent = k === "email" ? CONTACT[k] : "LinkedIn"; $("#contacts").prepend(a);
  }
  let lang = navigator.language?.startsWith("fr") ? "fr" : "en";
  try { lang = localStorage.lang || lang; } catch {}
  setLang(lang);
})();
