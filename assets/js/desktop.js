/* Linux-style desktop: top bar, dock, window manager, overview, quick settings. */
(function () {
  if (G.isMobile) return;
  const { h } = G;
  const BAR = 34, DOCK = 84, MIN_W = 300, MIN_H = 220;
  const DESKTOP = ["about", "projects", "pulse", "gallery", "resume", "terminal"];
  const DOCKED = ["about", "projects", "pulse", "terminal", "code", "gallery", "resume", "snake", "camera", "contact", "settings"];

  const layer = h("div.windows");
  const preview = h("div.snap-preview", { hidden: "" });
  const dock = h("nav.dock", { "aria-label": "Dock" });
  let wins = [], z = 10, count = 0, popover = null;

  const active = () => wins.filter((w) => !w.min).sort((a, b) => b.z - a.z)[0];
  const area = () => ({ x: 0, y: BAR, w: innerWidth, h: innerHeight - BAR });

  /* ---------- windows ---------- */
  function open(id) {
    closePopover(); toggleOverview(false);
    const app = G.app(id);
    const existing = wins.find((w) => w.app === app);
    if (existing && !app.multi) return focus(existing);

    const a = area(), n = count++ % 6;
    const w = Math.min(app.size[0], a.w - 24), ht = Math.min(app.size[1], a.h - DOCK - 16);
    const win = {
      app, min: false, snap: null,
      rect: { x: Math.max(12, (a.w - w) / 2 + (n - 2) * 26), y: Math.max(BAR + 8, BAR + (a.h - DOCK - ht) / 2 + (n - 2) * 20), w, h: ht },
    };
    const body = h("div.win-body");
    const bar = h("header.win-bar", null, h("span.win-title", null, app.name),
      h("div.win-ctl", null,
        G.iconButton("min", "Minimize", () => minimize(win)),
        G.iconButton("max", "Maximize", () => snap(win, win.snap === "max" ? null : "max")),
        G.iconButton("close", "Close", () => close(win), "win-close")));
    win.el = h("section.win" + (app.dark ? ".dark" : ""), { role: "dialog", "aria-label": app.name, tabindex: "-1" }, bar, body,
      ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((d) => h("i.rs." + d, { onpointerdown: (e) => resize(win, d, e) })));
    win.el.addEventListener("pointerdown", () => focus(win, true), true);
    bar.addEventListener("pointerdown", (e) => drag(win, bar, e));
    bar.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) snap(win, win.snap === "max" ? null : "max"); });
    wins.push(win);
    layer.append(win.el);
    place(win);
    focus(win);
    win.handle = app.mount(body, { close: () => close(win) }) || {};
    return win;
  }

  function place(win) {
    const a = area();
    const r = win.snap === "max" ? a : win.snap === "left" ? { ...a, w: a.w / 2 } : win.snap === "right" ? { ...a, x: a.w / 2, w: a.w / 2 } : win.rect;
    win.el.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;z-index:${win.z || 1}`;
    win.el.classList.toggle("snapped", !!win.snap);
    dockState();
  }
  function snap(win, to) { win.snap = to; place(win); }

  function focus(win, fromPointer) {
    const wasActive = active() === win && !win.min && win.z;
    win.min = false;
    win.el.classList.remove("minimized");
    if (!wasActive) { win.z = ++z; win.el.style.zIndex = win.z; }
    wins.forEach((w) => w.el.classList.toggle("active", w === win));
    if (!fromPointer) { win.el.focus({ preventScroll: true }); win.handle?.focus?.(); }
    dockState();
    return win;
  }
  function refocus() {
    const top = active();
    wins.forEach((w) => w.el.classList.toggle("active", w === top));
    dockState();
  }
  function minimize(win) { win.min = true; win.el.classList.add("minimized"); refocus(); }
  function close(win) {
    if (!wins.includes(win)) return;
    win.handle?.destroy?.();
    wins = wins.filter((w) => w !== win);
    win.el.remove();
    refocus();
  }

  /** Track a pointer until release. */
  function track(el, e, move, done) {
    el.setPointerCapture(e.pointerId);
    document.body.classList.add("dragging");
    const end = () => {
      el.removeEventListener("pointermove", move);
      ["pointerup", "pointercancel"].forEach((t) => el.removeEventListener(t, end));
      document.body.classList.remove("dragging");
      done && done();
    };
    el.addEventListener("pointermove", move);
    ["pointerup", "pointercancel"].forEach((t) => el.addEventListener(t, end));
  }

  function drag(win, bar, e) {
    if (e.button || e.target.closest("button")) return;
    const sx = e.clientX, sy = e.clientY;
    let start = null, target = null;
    track(bar, e, (m) => {
      if (!start) {
        if (Math.hypot(m.clientX - sx, m.clientY - sy) < 5) return;
        if (win.snap) {
          const ratio = sx / innerWidth;
          win.rect.x = win.snap === "max" ? sx - win.rect.w * ratio : sx - win.rect.w / 2;
          win.rect.y = BAR;
          win.snap = null;
        }
        start = { ...win.rect };
      }
      win.rect.x = Math.max(80 - win.rect.w, Math.min(innerWidth - 80, start.x + m.clientX - sx));
      win.rect.y = Math.max(BAR, Math.min(innerHeight - 50, start.y + m.clientY - sy));
      target = m.clientY <= BAR + 2 ? "max" : m.clientX <= 4 ? "left" : m.clientX >= innerWidth - 5 ? "right" : null;
      preview.hidden = !target;
      preview.dataset.side = target || "";
      place(win);
    }, () => { preview.hidden = true; if (target) snap(win, target); });
  }

  function resize(win, d, e) {
    if (win.snap || e.button) return;
    e.preventDefault();
    const s = { ...win.rect }, sx = e.clientX, sy = e.clientY;
    track(e.currentTarget, e, (m) => {
      const dx = m.clientX - sx, dy = m.clientY - sy, r = win.rect;
      if (d.includes("e")) r.w = Math.max(MIN_W, s.w + dx);
      if (d.includes("s")) r.h = Math.max(MIN_H, s.h + dy);
      if (d.includes("w")) { r.w = Math.max(MIN_W, s.w - dx); r.x = s.x + s.w - r.w; }
      if (d.includes("n")) { const y = Math.max(BAR, s.y + dy); r.h = Math.max(MIN_H, s.y + s.h - y); r.y = s.y + s.h - r.h; }
      place(win);
    });
  }

  addEventListener("resize", () => wins.forEach((w) => {
    w.rect.w = Math.min(w.rect.w, Math.max(MIN_W, innerWidth - 24));
    w.rect.h = Math.min(w.rect.h, Math.max(MIN_H, innerHeight - BAR - 24));
    w.rect.x = Math.max(80 - w.rect.w, Math.min(innerWidth - 80, w.rect.x));
    w.rect.y = Math.max(BAR, Math.min(innerHeight - 50, w.rect.y));
    place(w);
  }));

  /* ---------- dock ---------- */
  function dockClick(id) {
    const mine = wins.filter((w) => w.app.id === id);
    if (!mine.length) return open(id);
    const top = active();
    if (top && top.app.id === id && mine.length === 1) return minimize(top);
    focus(mine.sort((a, b) => a.z - b.z)[0]);
  }
  function dockState() {
    const extra = wins.map((w) => w.app.id).filter((id) => !DOCKED.includes(id));
    const ids = [...DOCKED, ...new Set(extra)];
    if (dock.dataset.ids !== ids.join()) {
      dock.dataset.ids = ids.join();
      dock.replaceChildren(
        ...ids.map((id) => h("button.dock-item", { type: "button", "data-id": id, "aria-label": G.app(id).name, onclick: () => dockClick(id) }, G.icon(G.app(id)), h("span.tip", null, G.app(id).name))),
        h("span.dock-sep"),
        h("button.dock-item.dock-grid", { type: "button", "aria-label": "Show all apps", onclick: () => toggleOverview() }, h("span.app-icon.plain", { html: G.glyph("grid") }), h("span.tip", null, "All apps")));
    }
    dock.querySelectorAll("[data-id]").forEach((b) => {
      b.classList.toggle("running", wins.some((w) => w.app.id === b.dataset.id));
      b.classList.toggle("current", active()?.app.id === b.dataset.id);
    });
    const top = active();
    document.body.classList.toggle("dock-hidden", !!(top && top.snap));
  }

  /* ---------- overview ---------- */
  const search = h("input", { type: "search", placeholder: "Type to search", "aria-label": "Search apps", oninput: fillOverview });
  const results = h("div.ov-grid");
  const overview = h("div.overview", { hidden: "", onclick: (e) => { if (e.target === overview || e.target === results) toggleOverview(false); } },
    h("label.ov-search", null, h("span", { html: G.glyph("search") }), search), results);

  function fillOverview() {
    const q = search.value.trim().toLowerCase();
    const hits = G.apps.filter((a) => a.name.toLowerCase().includes(q));
    results.replaceChildren(...(hits.length ? hits.map((a) => h("button.launcher", { type: "button", onclick: () => open(a.id) }, G.icon(a), h("span", null, a.name)))
      : [h("p.ov-none", null, "No apps match your search")]));
  }
  function toggleOverview(show = overview.hidden) {
    overview.hidden = !show;
    activities.setAttribute("aria-expanded", String(show));
    if (show) { closePopover(); search.value = ""; fillOverview(); search.focus(); }
  }
  search.addEventListener("keydown", (e) => { if (e.key === "Enter") results.querySelector("button")?.click(); });

  /* ---------- top bar ---------- */
  function closePopover() {
    if (!popover) return;
    popover.el.remove();
    popover.owner?.setAttribute("aria-expanded", "false");
    popover = null;
  }
  function togglePopover(owner, cls, build) {
    const same = popover && popover.owner === owner;
    closePopover();
    if (same) return;
    toggleOverview(false);
    const el = h("div.popover." + cls);
    build(el);
    document.getElementById("shell").append(el);
    owner.setAttribute("aria-expanded", "true");
    popover = { el, owner };
  }

  const activities = h("button.bar-btn", { type: "button", "aria-expanded": "false", onclick: () => toggleOverview() }, h("img", { src: "assets/images/icons/g-os.svg", alt: "", width: 16, height: 16 }), "G-OS");
  const helpBtn = h("button.bar-btn", { type: "button", onclick: () => open("help") }, "Help");
  const clock = h("button.bar-btn.clock", { type: "button", "aria-expanded": "false", onclick: () => togglePopover(clock, "cal-pop", (el) => G.calendar(el)) });
  const wifi = h("span"), batt = h("span.tray-batt");
  const tray = h("button.bar-btn.tray", { type: "button", "aria-label": "System menu", "aria-expanded": "false", onclick: () => togglePopover(tray, "quick", quick) }, wifi, batt, h("span", { html: G.glyph("power") }));
  let battery = null;

  function quick(el) {
    const confirmRow = h("div.q-confirm", { hidden: "" });
    const ask = (label, fn) => {
      confirmRow.hidden = false;
      confirmRow.replaceChildren(h("span", null, `${label} now?`), h("button.btn.small.primary", { type: "button", onclick: fn }, label), h("button.btn.small", { type: "button", onclick: () => { confirmRow.hidden = true; } }, "Cancel"));
    };
    const tile = (glyph, label, sub, on, onclick) => h("button.q-tile" + (on ? ".on" : ""), { type: "button", onclick }, h("span", { html: G.glyph(glyph) }), h("span", null, h("b", null, label), sub ? h("small", null, sub) : null));
    const render = () => {
      const dark = document.documentElement.dataset.theme === "dark";
      tiles.replaceChildren(
        tile(navigator.onLine ? "wifi" : "wifiOff", "Network", navigator.onLine ? "Connected" : "Disconnected", navigator.onLine, () => open("settings")),
        tile("moon", "Dark mode", dark ? "On" : "Off", dark, () => { G.toggleTheme(); render(); }),
        tile("fullscreen", "Full screen", null, !!document.fullscreenElement, () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}))?.then?.(render)),
        tile("image", "Screenshot", null, false, screenshot));
    };
    const tiles = h("div.q-tiles");
    el.append(h("div.q-top", null, h("span.q-batt", null, battery ? `${battery.level}%${battery.charging ? ", charging" : ""}` : G.date()),
      G.iconButton("settings", "Settings", () => open("settings")), G.iconButton("restart", "Restart", () => ask("Restart", G.power.restart)), G.iconButton("power", "Shut down", () => ask("Shut down", G.power.off))), confirmRow, tiles);
    render();
  }

  let shotLib;
  function screenshot() {
    closePopover();
    shotLib = shotLib || new Promise((ok, bad) => document.head.append(h("script", { src: "https://html2canvas.hertzen.com/dist/html2canvas.min.js", onload: ok, onerror: () => { shotLib = null; bad(); } })));
    shotLib.then(() => window.html2canvas(document.body, { useCORS: true, logging: false })).then((c) => {
      h("a", { href: c.toDataURL("image/png"), download: `screenshot-${Date.now()}.png` }).click();
      G.toast("Screenshot saved. Embedded sites may appear blank.");
    }).catch(() => G.toast("Couldn't take a screenshot."));
  }

  /* ---------- desktop ---------- */
  const icons = h("div.desk-icons", null, DESKTOP.map((id) => h("button.desk-icon", {
    type: "button", title: "Double-click to open",
    ondblclick: () => open(id),
    onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); open(id); } },
    // Touch screens and screen readers have no double-click
    onclick: (e) => { if (e.pointerType === "touch" || e.detail === 0) open(id); },
  }, G.icon(G.app(id)), h("span", null, G.app(id).name))));
  const desk = h("div.desk", null, icons);

  desk.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    closePopover();
    const item = (label, fn) => h("button", { type: "button", onclick: () => { closePopover(); fn(); } }, label);
    const el = h("div.popover.menu", null,
      item("Next wallpaper", () => {
        const i = G.wallpapers.findIndex((w) => w.src === G.wallpaper);
        G.setWallpaper(G.wallpapers[(i + 1) % G.wallpapers.length].src);
      }),
      item("Open terminal", () => open("terminal")), item("Show all apps", () => toggleOverview(true)), item("Settings", () => open("settings")));
    document.getElementById("shell").append(el);
    el.style.left = Math.min(e.clientX, innerWidth - el.offsetWidth - 8) + "px";
    el.style.top = Math.min(e.clientY, innerHeight - el.offsetHeight - 8) + "px";
    popover = { el, owner: null };
  });

  document.addEventListener("pointerdown", (e) => {
    if (popover && !popover.el.contains(e.target) && !popover.owner?.contains(e.target)) closePopover();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closePopover(); toggleOverview(false); }
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyR") { e.preventDefault(); open("terminal"); }
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyA") { e.preventDefault(); toggleOverview(); }
  });

  G.shell = { open };

  G.boot = function () {
    document.getElementById("shell").append(desk, layer, preview,
      h("header.topbar", null, h("div", null, activities, helpBtn), clock, h("div.bar-right", null, tray)),
      overview, dock);
    G.everyMinute(() => { clock.textContent = `${G.date()}  ${G.time()}`; });
    const net = () => { wifi.innerHTML = G.glyph(navigator.onLine ? "wifi" : "wifiOff"); };
    addEventListener("online", net); addEventListener("offline", net); net();
    G.onBattery((b) => { battery = b; batt.innerHTML = G.batterySvg(b) + `<span>${b.level}%</span>`; });
    dockState();
    let seen = true;
    try { seen = sessionStorage.getItem("seen"); sessionStorage.setItem("seen", "1"); } catch (e) { /* storage blocked */ }
    if (!seen) open("about");
  };
})();
