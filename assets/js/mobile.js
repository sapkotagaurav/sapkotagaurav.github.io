/* Android-style phone: home screen, app drawer, notification shade, recents, navigation bar. */
(function () {
  if (!G.isMobile) return;
  const { h } = G;
  const HOME = ["pulse", "projects", "resume", "gallery", "code", "snake", "calendar", "help"];
  const DOCK = ["contact", "terminal", "about", "camera", "settings"];

  let layers = [];          // what "back" closes, newest last: { name, hide }
  let skipPop = 0, skipTimer;
  const running = new Map(); // app id -> { app, el, handle }

  /* ---------- back stack, tied to the phone's real back button ---------- */
  function push(name, hide) {
    const top = layers[layers.length - 1];
    if (top) { layers.pop(); top.hide(); layers.push({ name, hide }); return; }
    layers.push({ name, hide });
    history.pushState({ depth: 1 }, "");
  }
  function back() {
    const top = layers.pop();
    if (!top) return;
    top.hide();
    skipPop++;
    clearTimeout(skipTimer);
    skipTimer = setTimeout(() => { skipPop = 0; }, 400);
    history.back();
  }
  addEventListener("popstate", () => {
    if (skipPop) { skipPop--; return; }
    const top = layers.pop();
    if (top) top.hide();
  });
  const isOpen = (name) => layers.some((l) => l.name === name);

  /* ---------- apps ---------- */
  function open(id) {
    if (isOpen("app:" + id)) return;
    const app = G.app(id);
    let r = running.get(id);
    const fresh = !r;
    if (fresh) {
      const body = h("div.m-app-body");
      const el = h("section.m-app" + (app.dark ? ".dark" : ""), { "aria-label": app.name, hidden: "" },
        h("header.m-app-bar", null, G.iconButton("back", "Back", back), h("h1", null, app.name)), body);
      r = { app, el, body };
      appsLayer.append(el);
    }
    running.delete(id);
    running.set(id, r); // most recent last
    push("app:" + id, () => { r.el.hidden = true; document.body.classList.remove("in-app", "in-dark-app"); r.handle?.pause?.(); });
    r.el.hidden = false;
    document.body.classList.add("in-app");
    document.body.classList.toggle("in-dark-app", !!app.dark);
    if (fresh) r.handle = app.mount(r.body, { close: () => kill(id) }) || {};
    else r.handle?.resume?.();
  }
  function kill(id) {
    const r = running.get(id);
    if (!r) return;
    if (isOpen("app:" + id)) back();
    r.handle?.destroy?.();
    r.el.remove();
    running.delete(id);
  }

  /* ---------- sheets ---------- */
  function sheet(name, el, onShow) {
    return () => {
      if (isOpen(name)) return back();
      onShow && onShow();
      push(name, () => { el.classList.remove("open"); el.inert = true; });
      el.inert = false;
      el.classList.add("open");
    };
  }

  const launcher = (id) => h("button.m-launch", { type: "button", onclick: () => open(id) }, G.icon(G.app(id)), h("span", null, G.app(id).name));

  // App drawer
  const dSearch = h("input", { type: "search", placeholder: "Search apps", "aria-label": "Search apps", oninput: fillDrawer });
  const dGrid = h("div.m-grid");
  const drawer = h("div.m-drawer", { "aria-label": "All apps" }, h("div.grab"), h("label.m-search", null, h("span", { html: G.glyph("search") }), dSearch), dGrid);
  function fillDrawer() {
    const q = dSearch.value.trim().toLowerCase();
    const hits = G.apps.filter((a) => a.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
    dGrid.replaceChildren(...(hits.length ? hits.map((a) => launcher(a.id)) : [h("p.m-none", null, "No apps found")]));
  }
  dSearch.addEventListener("keydown", (e) => { if (e.key === "Enter") dGrid.querySelector("button")?.click(); });
  const toggleDrawer = sheet("drawer", drawer, () => { dSearch.value = ""; fillDrawer(); drawer.scrollTop = 0; });

  // Notification shade
  const shade = h("div.m-shade", { "aria-label": "Quick settings" });
  const toggleShade = sheet("shade", shade, fillShade);
  function fillShade() {
    const tile = (glyph, label, sub, on, fn) => h("button.q-tile" + (on ? ".on" : ""), { type: "button", onclick: fn }, h("span", { html: G.glyph(glyph) }), h("span", null, h("b", null, label), sub ? h("small", null, sub) : null));
    const dark = document.documentElement.dataset.theme === "dark";
    const confirmRow = h("div.q-confirm", { hidden: "" });
    const ask = () => {
      confirmRow.hidden = false;
      confirmRow.replaceChildren(h("button.btn.small.primary", { type: "button", onclick: G.power.off }, "Power off"), h("button.btn.small", { type: "button", onclick: G.power.restart }, "Restart"), h("button.btn.small", { type: "button", onclick: () => { confirmRow.hidden = true; } }, "Cancel"));
    };
    shade.replaceChildren(
      h("div.m-shade-head", null, h("b", null, G.time()), h("span", null, G.date())),
      h("div.q-tiles", null,
        tile(navigator.onLine ? "wifi" : "wifiOff", "Internet", navigator.onLine ? "Connected" : "Offline", navigator.onLine, () => open("settings")),
        tile("moon", "Dark mode", dark ? "On" : "Off", dark, () => { G.toggleTheme(); fillShade(); }),
        tile("image", "Wallpaper", null, false, () => open("settings")),
        tile("power", "Power", null, false, ask)),
      confirmRow,
      h("h2", null, "Notifications"),
      h("button.m-note", { type: "button", onclick: () => open("about") }, G.icon(G.app("about")), h("span", null, h("b", null, "Welcome to G-OS"), h("small", null, "Tap to read about Gaurab"))),
      h("button.m-note", { type: "button", onclick: () => open("pulse") }, G.icon(G.app("pulse")), h("span", null, h("b", null, "Pulse"), h("small", null, "My self-hosted music player"))),
      h("div.grab"));
  }

  // Recents
  const recents = h("div.m-recents", { "aria-label": "Recent apps" });
  const toggleRecents = sheet("recents", recents, fillRecents);
  function fillRecents() {
    const list = [...running.values()].reverse();
    recents.replaceChildren(list.length
      ? h("div.m-cards", null, list.map((r) => card(r)))
      : h("p.m-none", null, "No recent apps"),
    list.length ? h("button.btn.m-clear", { type: "button", onclick: () => { [...running.keys()].forEach(kill); back(); } }, "Clear all") : "");
  }
  function card(r) {
    const el = h("div.m-card", null,
      h("button.m-card-open", { type: "button", "aria-label": `Open ${r.app.name}`, onclick: () => open(r.app.id), style: `--c1:${r.app.color[0]};--c2:${r.app.color[1]}` }, G.icon(r.app), h("b", null, r.app.name)),
      G.iconButton("close", `Close ${r.app.name}`, () => dismiss()));
    const dismiss = () => { kill(r.app.id); running.size ? fillRecents() : back(); };
    swipe(el, { up: dismiss });
    return el;
  }

  /* ---------- gestures ---------- */
  function swipe(el, on, ok = () => true) {
    let s = null;
    el.addEventListener("touchstart", (e) => { s = e.touches.length === 1 && ok(e) ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    el.addEventListener("touchend", (e) => {
      if (!s) return;
      const dx = e.changedTouches[0].clientX - s[0], dy = e.changedTouches[0].clientY - s[1];
      s = null;
      if (Math.abs(dy) < 45 || Math.abs(dy) < Math.abs(dx) * 1.3) return;
      const fn = dy < 0 ? on.up : on.down;
      if (fn) fn();
    });
  }

  function goHome() { if (layers.length) back(); }

  /* ---------- screen ---------- */
  const sTime = h("span"), sBatt = h("span.s-batt"), wifi = h("span");
  const status = h("button.m-status", { type: "button", "aria-label": "Open quick settings", onclick: () => toggleShade() }, sTime, h("span.s-right", null, wifi, sBatt));
  const appsLayer = h("div.m-apps");
  const gTime = h("b"), gDate = h("span");
  const home = h("div.m-home", null,
    h("div.m-glance", null, gTime, gDate),
    h("button.m-widget", { type: "button", onclick: () => open("about") },
      h("span.avatar", { "aria-hidden": "true" }, "GS"),
      h("span", null, h("b", null, G.data.name), h("small", null, "Software developer, CS at Missouri State"))),
    h("div.m-grid.m-home-grid", null, HOME.map(launcher)),
    h("div.m-bottom", null,
      h("button.m-up", { type: "button", "aria-label": "Show all apps", onclick: () => toggleDrawer() }, h("span", { html: G.glyph("back") })),
      h("div.m-dock", null, DOCK.map((id) => h("button.m-launch", { type: "button", "aria-label": G.app(id).name, onclick: () => open(id) }, G.icon(G.app(id))))),
      h("button.m-search", { type: "button", onclick: () => { toggleDrawer(); dSearch.focus(); } }, h("span", { html: G.glyph("search") }), "Search apps")));
  const nav = h("nav.m-nav", { "aria-label": "Navigation" },
    G.iconButton("back", "Back", back), G.iconButton("home", "Home", goHome), G.iconButton("recents", "Recent apps", () => toggleRecents()));

  swipe(home, { up: () => toggleDrawer(), down: () => toggleShade() });
  swipe(status, { down: () => { if (!isOpen("shade")) toggleShade(); } });
  swipe(drawer, { down: back }, () => drawer.scrollTop <= 0);
  swipe(shade, { up: back }, () => shade.scrollHeight <= shade.clientHeight + 2);
  [drawer, shade, recents].forEach((el) => { el.inert = true; });

  G.shell = { open };

  G.boot = function () {
    if (history.state && history.state.depth) history.replaceState(null, "");
    document.getElementById("shell").append(home, appsLayer, drawer, recents, shade, status, nav);
    G.everyMinute(() => {
      sTime.textContent = G.time();
      gTime.textContent = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/ [AP]M/, "");
      gDate.textContent = G.date(new Date(), { weekday: "long", month: "long", day: "numeric" });
    });
    const net = () => { wifi.innerHTML = G.glyph(navigator.onLine ? "wifi" : "wifiOff"); };
    addEventListener("online", net); addEventListener("offline", net); net();
    G.onBattery((b) => { sBatt.innerHTML = G.batterySvg(b) + `<span>${b.level}%</span>`; });
  };
})();
