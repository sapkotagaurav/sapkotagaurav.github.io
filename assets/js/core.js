/* Shared helpers, icons and settings used by both interfaces. */
const G = { apps: [], shell: null };

G.isMobile = document.documentElement.dataset.shell === "mobile";

/** Create an element: h("button.primary", {onclick}, "Save") */
G.h = function (spec, props, ...children) {
  const [tag, ...classes] = spec.split(".");
  const el = document.createElement(tag || "div");
  if (classes.length) el.className = classes.join(" ");
  Object.entries(props || {}).forEach(([k, v]) => {
    if (v == null) return;
    if (k === "html") el.innerHTML = v;
    else if (k === "style") el.style.cssText = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  });
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
};

const PATHS = {
  terminal: '<path d="m5 7 5 5-5 5M12.5 17.5h6.5"/>',
  about: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-4.2 3.7-6 7.5-6s6.9 1.8 7.5 6"/>',
  projects: '<path d="M3 7.5A2 2 0 0 1 5 5.5h4l2.2 2.5H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gallery: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m21 15.5-5-5-9 9"/>',
  resume: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7"/>',
  pulse: '<path d="M2.5 12.5h4l2-5 3 10 2.5-7 1.5 2h6"/>',
  snake: '<path d="M4 18.5h10.5a3.25 3.25 0 0 0 0-6.5h-5a3.25 3.25 0 0 1 0-6.5H17"/><circle cx="19.5" cy="5.5" r=".8"/>',
  code: '<path d="m7.5 7-5 5 5 5M16.5 7l5 5-5 5M13.8 4.5l-3.6 15"/>',
  camera: '<path d="M4 7.5h3.2L9 5h6l1.8 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 2.8V7M16 2.8V7"/>',
  settings: '<path d="M3 7h9.5M18.5 7H21M3 17h2.5M11.5 17H21"/><circle cx="15.5" cy="7" r="2.8"/><circle cx="8.5" cy="17" r="2.8"/>',
  contact: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7.5 8.5 6 8.5-6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.5a2.8 2.8 0 1 1 4 2.5c-.9.5-1.3 1-1.3 2M12 17.2v.1"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.7a9 9 0 0 1 12.4 0M9 16.2a4.3 4.3 0 0 1 6 0M12 19.5v.1"/>',
  wifiOff: '<path d="M3 3l18 18M9 16.2a4.3 4.3 0 0 1 6 0M5.8 12.7a9 9 0 0 1 4.7-2.4M2.5 9A14 14 0 0 1 7 6.3M12 5.2A14 14 0 0 1 21.5 9M12 19.5v.1"/>',
  power: '<path d="M12 3v9M6.5 6.5a8 8 0 1 0 11 0"/>',
  restart: '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3.5v4.5h-4.5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  grid: '<path d="M5 5h.1M12 5h.1M19 5h.1M5 12h.1M12 12h.1M19 12h.1M5 19h.1M12 19h.1M19 19h.1" stroke-width="3.6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  min: '<path d="M6 12h12"/>',
  max: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  home: '<circle cx="12" cy="12" r="6.5"/>',
  recents: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  image: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m3 16 5-5 4 4 3-3 6 6"/>',
  fullscreen: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M4 20h16"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
};

G.glyph = (name) =>
  `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${PATHS[name] || ""}</svg>`;

/** App icon tile. Desktop draws it as a rounded square, mobile as a circle. */
G.icon = (app) =>
  G.h("span.app-icon", { style: `--c1:${app.color[0]};--c2:${app.color[1]}`, html: G.glyph(app.glyph || app.id) });

G.iconButton = (glyph, label, onclick, cls) =>
  G.h("button.icon-btn" + (cls ? "." + cls : ""), { type: "button", "aria-label": label, title: label, onclick, html: G.glyph(glyph) });

G.app = (id) => G.apps.find((a) => a.id === id);
G.open = (id) => G.shell.open(id);

/* ---------- saved settings ---------- */
G.store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } },
};

G.wallpapers = [
  { id: "himal", name: "Himal", src: "assets/images/wallpaper/himal.svg", thumb: "assets/images/wallpaper/himal.svg" },
  { id: "cat", name: "Cat", src: "assets/images/wallpaper/cat.jpg", thumb: "assets/images/wallpaper/cat-thumb.jpg" },
  { id: "dog", name: "Dog", src: "assets/images/wallpaper/dog.jpg", thumb: "assets/images/wallpaper/dog-thumb.jpg" },
  { id: "dortmund", name: "Dortmund", src: "assets/images/wallpaper/dortmund.jpg", thumb: "assets/images/wallpaper/dortmund-thumb.jpg" },
];

G.setWallpaper = function (src) {
  document.body.style.backgroundImage = `url("${encodeURI(decodeURI(src)).replace(/"/g, "%22")}")`;
  G.wallpaper = src;
  G.store.set("wallpaper-src", src);
  document.dispatchEvent(new Event("settings"));
};

G.setTheme = function (theme) {
  document.documentElement.dataset.theme = theme;
  G.store.set("theme", theme);
  document.dispatchEvent(new Event("settings"));
};
G.toggleTheme = () => G.setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

/* ---------- device info ---------- */
G.time = (d = new Date()) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
G.date = (d = new Date(), opts = { weekday: "short", month: "short", day: "numeric" }) => d.toLocaleDateString("en-US", opts);

/** Run now and then at the start of every minute. */
G.everyMinute = function (fn) {
  fn();
  setTimeout(() => { fn(); setInterval(fn, 60000); }, 60000 - (Date.now() % 60000));
};

G.onBattery = function (fn) {
  if (!navigator.getBattery) return;
  navigator.getBattery().then((b) => {
    const tell = () => fn({ level: Math.round(b.level * 100), charging: b.charging });
    b.addEventListener("levelchange", tell);
    b.addEventListener("chargingchange", tell);
    tell();
  }).catch(() => {});
};

G.batterySvg = ({ level, charging }) =>
  `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="7.5" width="17" height="9" rx="2.5"/><path d="M21.5 10.5v3" stroke-linecap="round"/><rect x="4" y="9.5" width="${(13 * level) / 100}" height="5" rx="1" fill="currentColor" stroke="none"/>${charging ? '<path d="m11.5 4-3 8h4l-2 8" stroke="var(--accent)" stroke-width="2"/>' : ""}</svg>`;

let network;
/** Public IP and rough location; only requested when something displays it. */
G.network = function () {
  network = network || fetch("https://ipapi.co/json/").then((r) => {
    if (!r.ok) throw new Error("lookup failed");
    return r.json();
  }).then((d) => ({ ip: d.ip || "Unavailable", location: [d.city, d.region, d.postal].filter(Boolean).join(", ") || "Unavailable" }))
    .catch(() => { network = null; return { ip: "Unavailable", location: "Unavailable" }; });
  return network;
};

/* ---------- power ---------- */
G.power = {
  off() {
    document.body.style.backgroundImage = "none";
    document.body.className = "powered-off";
    const on = G.h("button.power-on", { type: "button", onclick: () => location.reload(), html: G.glyph("power") }, G.h("span", null, "Turn on"));
    document.getElementById("shell").replaceChildren(on);
    on.focus();
  },
  restart() { location.reload(); },
};

G.toast = function (text) {
  document.querySelector(".toast")?.remove();
  const t = G.h("div.toast", { role: "status" }, text);
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
};
