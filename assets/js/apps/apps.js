/* App registry. mount(root, ctx) fills the window and may return { focus, pause, destroy }. */
(function () {
  const { h } = G;
  const ext = (label, url, cls = "btn", glyph = "external") =>
    h("a." + cls, { href: url, target: "_blank", rel: "noopener" }, h("span", { html: G.glyph(glyph) }), label);
  const btn = (label, onclick, cls = "btn") => h("button." + cls, { type: "button", onclick }, label);

  function frame(root, title, url) {
    root.append(
      h("div.frame-app", null,
        h("div.frame-bar", null, h("span", null, new URL(url).host), ext("Open in new tab", url, "text-btn")),
        h("iframe", { src: url, title, allow: "fullscreen" })));
  }

  function about(root) {
    root.append(h("article.page.about", null,
      h("header.about-head", null,
        h("div.avatar", { "aria-hidden": "true" }, "GS"),
        h("div", null, h("h1", null, G.data.name), h("p.muted", null, "Software developer from Nepal, studying Computer Science at Missouri State University"))),
      h("div.row", null, btn("View resume", () => G.open("resume"), "btn.primary"), btn("Projects", () => G.open("projects")), btn("Contact", () => G.open("contact"))),
      G.data.about.map((p) => h("p", null, p))));
  }

  function projects(root) {
    root.append(h("div.page", null, h("div.cards", null, G.data.projects.map((p) =>
      h("section.card", null,
        h("h2", null, p.name),
        h("div.tags", null, p.stack.map((s) => h("span", null, s))),
        p.note ? h("p.muted", null, p.note) : null,
        h("div.row", null,
          p.app ? btn("Open app", () => G.open(p.app), "btn.small") : null,
          p.github ? ext("GitHub", p.github, "btn.small") : null,
          p.preview ? ext("Preview", p.preview, "btn.small") : null))))));
  }

  function pulse(root) {
    root.append(h("div.pulse", null,
      h("img", { src: "assets/images/icons/pulse.svg", alt: "", width: 104, height: 104 }),
      h("h1", null, "Pulse"),
      h("p", null, "A self-hosted music player I built for touch screens, with a Svelte front end and a FastAPI server."),
      ext("Open Pulse", G.data.pulse, "btn.pulse-btn"),
      h("p.pulse-note", null, h("span", { html: G.glyph("lock") }), "Private server. Only approved devices can get in, so it shows “Not Found” on any other device.")));
  }

  function gallery(root) {
    let i = 1;
    const total = 5;
    const big = h("img", { alt: "" });
    const thumbs = Array.from({ length: total }, (_, n) =>
      h("button", { type: "button", "aria-label": `Show photo ${n + 1}`, onclick: () => show(n + 1) }, h("img", { src: `assets/images/gal/thumbs/${n + 1}.jpg`, alt: "" })));
    function show(n) {
      i = ((n - 1 + total) % total) + 1;
      big.src = `assets/images/gal/${i}.jpg`;
      big.alt = `Photo ${i} of ${total}`;
      thumbs.forEach((t, k) => t.setAttribute("aria-pressed", String(k === i - 1)));
    }
    const stage = h("div.gal-stage", null, big,
      G.iconButton("back", "Previous photo", () => show(i - 1), "gal-prev"), G.iconButton("next", "Next photo", () => show(i + 1), "gal-next"));
    let x = null;
    stage.addEventListener("touchstart", (e) => { x = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - x;
      if (x !== null && Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
      x = null;
    });
    root.append(h("div.gallery", { onkeydown: (e) => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); } }, stage, h("div.gal-thumbs", null, thumbs)));
    show(1);
  }

  function resume(root) {
    const actions = h("div.row", null,
      ext("Open PDF", G.data.resume, "btn.primary"),
      h("a.btn", { href: G.data.resume, download: "Gaurab-Sapkota-resume.pdf" }, h("span", { html: G.glyph("download") }), "Download"));
    if (G.isMobile) {
      root.append(h("div.page.center", null, G.icon(G.app("resume")), h("h1", null, "Resume"), h("p.muted", null, "Opens in your phone's PDF viewer."), actions));
    } else {
      root.append(h("object.pdf", { data: G.data.resume, type: "application/pdf", "aria-label": "Resume PDF" },
        h("div.page.center", null, h("p", null, "Your browser can't show PDFs here."), actions)));
    }
  }

  function contact(root) {
    root.append(h("div.page", null, h("div.list", null, G.data.social.map((s) =>
      h("a", { href: s.url, target: /^https/.test(s.url) ? "_blank" : null, rel: "noopener" }, h("b", null, s.name), h("span.muted", null, s.handle))))));
  }

  function camera(root) {
    const video = h("video", { autoplay: "", playsinline: "", muted: "" });
    video.muted = true;
    const msg = h("p.cam-msg", { role: "status" }, "Starting the camera…");
    const shot = h("a.cam-shot", { "aria-label": "Save the last photo", hidden: "" });
    const shutter = h("button.cam-shutter", { type: "button", "aria-label": "Take photo", disabled: "", onclick: take });
    let stream, gone = false;
    root.append(h("div.camera", null, h("div.cam-view", null, video, msg), h("div.cam-bar", null, h("span"), shutter, shot)));

    function start() {
      if (!navigator.mediaDevices) { msg.textContent = "Camera isn't available in this browser."; return; }
      navigator.mediaDevices.getUserMedia({ video: true, audio: false }).then((s) => {
        if (gone) return s.getTracks().forEach((t) => t.stop());
        stream = s; video.srcObject = s; msg.hidden = true; shutter.disabled = false;
      }).catch(() => { msg.hidden = false; msg.textContent = "Camera is blocked or missing. Allow camera access, then reopen this app."; });
    }
    function stop() { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; shutter.disabled = true; }
    function take() {
      const c = h("canvas", { width: video.videoWidth, height: video.videoHeight });
      c.getContext("2d").drawImage(video, 0, 0);
      shot.href = c.toDataURL("image/jpeg", 0.92);
      shot.download = `photo-${Date.now()}.jpg`;
      shot.style.backgroundImage = `url(${shot.href})`;
      shot.hidden = false;
      G.toast("Photo taken. Select the thumbnail to save it.");
    }
    start();
    return {
      destroy() { gone = true; stop(); },
      pause() { gone = true; stop(); msg.hidden = false; msg.textContent = "Camera paused"; },
      resume() { gone = false; start(); },
    };
  }

  function settings(root) {
    const walls = h("div.walls"), theme = h("button.switch", { type: "button", role: "switch", "aria-label": "Dark mode", onclick: G.toggleTheme });
    const net = { ip: h("span.muted", null, "Looking up…"), loc: h("span.muted", null, "Looking up…") };
    const row = (a, b) => h("div.setting", null, h("span", null, a), b);
    function sync() {
      theme.setAttribute("aria-checked", String(document.documentElement.dataset.theme === "dark"));
      walls.replaceChildren(...G.wallpapers.map((w) => h("button", {
        type: "button", "aria-pressed": String(G.wallpaper === w.src), onclick: () => G.setWallpaper(w.src),
      }, h("img", { src: w.thumb, alt: "" }), h("span", null, w.name))));
    }
    root.append(h("div.page.settings", null,
      h("h2", null, "Wallpaper"), walls,
      h("h2", null, "Appearance"), h("div.group", null, row("Dark mode", theme)),
      h("h2", null, "About this device"),
      h("div.group", null, row("System", h("span.muted", null, G.isMobile ? "G-OS Mobile" : "G-OS Desktop")), row("Platform", h("span.muted", null, navigator.platform || "Unknown")),
        row("Network", h("span.muted", null, navigator.onLine ? "Connected" : "Disconnected")), row("IP address", net.ip), row("Location", net.loc))));
    sync();
    document.addEventListener("settings", sync);
    G.network().then((n) => { net.ip.textContent = n.ip; net.loc.textContent = n.location; });
    return { destroy: () => document.removeEventListener("settings", sync) };
  }

  function help(root) {
    const tips = G.isMobile
      ? ["Swipe up on the home screen to see every app.", "Swipe down to open quick settings.", "Use the buttons at the bottom for back, home and recent apps."]
      : ["Double-click a desktop icon, or click one in the dock.", "Drag a window to a screen edge to tile it, or to the top to maximize it.", "Press Alt+R for a terminal and Alt+A for all apps.", "Right-click the desktop to change the wallpaper."];
    root.append(h("div.page", null, h("h1", null, "Help"), h("ul", null, tips.map((t) => h("li", null, t))), h("p.muted", null, "Built with plain HTML, CSS and JavaScript.")));
  }

  G.apps = [
    { id: "about", name: "About Me", color: ["#7c8cf8", "#4b57c9"], size: [680, 600], mount: about },
    { id: "projects", name: "Projects", color: ["#ffb054", "#e07a1f"], size: [780, 560], mount: projects },
    { id: "pulse", name: "Pulse", color: ["#ff3d6e", "#ff7a45"], size: [460, 560], mount: pulse },
    { id: "resume", name: "Resume", color: ["#5cc8a8", "#22866c"], size: [760, 680], mount: resume },
    { id: "gallery", name: "Gallery", color: ["#d583e8", "#8f45b5"], size: [820, 600], mount: gallery },
    { id: "terminal", name: "Terminal", color: ["#4a4558", "#1d1a26"], size: [720, 460], multi: true, dark: true, mount: (r, c) => G.terminal(r, c) },
    { id: "code", name: "Source Code", color: ["#4aa8f0", "#1e66b8"], size: [980, 640], mount: (r) => frame(r, "Source code", "https://github1s.com/sapkotagaurav/sapkotagaurav.github.io") },
    { id: "snake", name: "Snake", color: ["#86cf6c", "#3c8a3a"], size: [622, 700], mount: (r) => (G.isMobile ? G.snake(r) : frame(r, "Snake", "https://gaurabsapkota.com.np/snake/")) },
    { id: "camera", name: "Camera", color: ["#8894a8", "#465066"], size: [640, 540], dark: true, mount: camera },
    { id: "calendar", name: "Calendar", color: ["#ff8a7a", "#cf4a48"], size: [400, 440], mount: (r) => G.calendar(r) },
    { id: "contact", name: "Contact", color: ["#4fc3d9", "#1b7f99"], size: [480, 560], mount: contact },
    { id: "settings", name: "Settings", color: ["#a8a0b8", "#645a78"], size: [620, 600], mount: settings },
    { id: "help", name: "Help", color: ["#f5c451", "#c08a12"], size: [480, 380], mount: help },
  ];
})();
