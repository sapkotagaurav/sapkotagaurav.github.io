/* Terminal. Each window gets its own session. */
G.terminal = function (root, ctx) {
  const { h } = G;
  const history = [];
  let cursor = 0;

  const out = h("div.term-out");
  const input = h("input.term-input", { type: "text", "aria-label": "Terminal command", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false" });
  const form = h("form.term-line", { onsubmit: submit }, h("span.term-prompt", null, "gaurab@g-os:~$"), input);
  const body = h("div.term-body", { onclick: () => { if (!String(getSelection())) input.focus(); } }, out, form);
  const chips = h("div.term-chips", null, ["help", "neofetch", "projects", "social", "apps", "clear"].map((c) =>
    h("button", { type: "button", onclick: () => run(c) }, c)));
  root.append(h("div.term", null, body, G.isMobile ? chips : null));

  const print = (...nodes) => { out.append(h("div.term-row", null, ...nodes)); };
  const link = (text, url) => h("a", { href: url, target: "_blank", rel: "noopener" }, text);
  const list = (rows) => rows.forEach(([a, b]) => print(h("b", null, a.padEnd(14)), b));
  const openApp = (id) => { print(`Opening ${G.app(id).name}…`); G.open(id); };
  const visit = (s) => { print(`Opening ${s.name}: `, link(s.handle, s.url)); window.open(s.url, "_blank", "noopener"); };
  const wall = (id) => { G.setWallpaper(G.wallpapers.find((w) => w.id === id).src); print("Wallpaper applied."); };

  const commands = {
    help: { help: "List all commands", run: () => { list(Object.keys(commands).map((c) => [c, commands[c].help])); print("Use “man <command>” for options."); } },
    man: {
      help: "Show the manual for a command", usage: "man <command>",
      run(a) {
        const c = own(commands, a);
        if (!c) return print(a ? `No manual entry for ${a}` : "What manual page do you want? Try “man wallpaper”.");
        print(h("b", null, a), ` — ${c.help}`);
        if (c.usage) print(`usage: ${c.usage}`);
        Object.entries(c.args || {}).forEach(([k, v]) => print(`  --${k.padEnd(12)}${v.help}`));
      },
    },
    apps: { help: "List the apps", run: () => list(G.apps.map((a) => [a.id, a.name])) },
    open: {
      help: "Open an app", usage: "open <app>",
      run(a) { own(Object.fromEntries(G.apps.map((x) => [x.id, 1])), a) ? openApp(a) : print(`No app called “${a || ""}”. Try “apps”.`); },
    },
    neofetch: {
      help: "Show system information",
      run() {
        const shell = G.isMobile ? "Android" : "Linux";
        print(h("pre.term-art", null, "      /\\\n     /  \\  /\\\n    / /\\ \\/  \\\n   / /  \\ \\ / \\\n  /_/    \\_\\___\\"));
        list([["OS", `G-OS (${shell} style)`], ["Host", navigator.platform || "Unknown"], ["Display", `${innerWidth}×${innerHeight}`], ["Theme", document.documentElement.dataset.theme], ["Apps", String(G.apps.length)]]);
      },
    },
    projects: {
      help: "List my projects",
      run: () => G.data.projects.forEach((p) => print(h("b", null, p.name.padEnd(14)), p.stack.join(", "), p.github ? [" · ", link("GitHub", p.github)] : "", p.preview ? [" · ", link("Preview", p.preview)] : "", p.note ? ` · ${p.note}` : "")),
    },
    resume: {
      help: "Open my resume",
      run: () => openApp("resume"),
      args: {
        view: { help: "Open the resume window", run: () => openApp("resume") },
        download: { help: "Download the resume", run: () => { print("Downloading resume.pdf…"); h("a", { href: G.data.resume, download: "Gaurab-Sapkota-resume.pdf" }).click(); } },
      },
    },
    social: {
      help: "Ways to reach me",
      run: () => G.data.social.forEach((s) => print(h("b", null, s.name.padEnd(14)), link(s.handle, s.url))),
      args: Object.fromEntries(G.data.social.map((s) => [s.id, { help: s.name, run: () => visit(s) }])),
    },
    gaurab: { help: "Print my name", run: () => print("That's me"), args: { f: { help: "Print my full name", run: () => print(G.data.name) } } },
    whoami: { help: "Print my name", run: () => print("Gaurab"), args: { i: { help: "Print your IP address", run: ip } } },
    ip: { help: "Print your IP address", run: ip },
    hostname: { help: "Print the hostname", run: () => print("g-os") },
    uname: { help: "Print browser information", run: () => print(navigator.userAgent), args: { a: { help: "Print the system name", run: () => print("G-OS Linux") } } },
    date: { help: "Print the date and time", run: () => print(new Date().toString()) },
    cd: { help: "Change the directory", run: () => print("Cannot change the directory") },
    wallpaper: {
      help: "Change the wallpaper", usage: "wallpaper --<name>",
      run: () => wall("himal"),
      args: {
        ...Object.fromEntries(G.wallpapers.map((w) => [w.id, { help: `Use the ${w.name} wallpaper`, run: () => wall(w.id) }])),
        r: { help: "Pick one at random", run: () => wall(G.wallpapers[Math.floor(Math.random() * G.wallpapers.length)].id) },
        u: {
          help: "Use an image from a URL: wallpaper --u <url>",
          run(url) {
            if (!url) return print("No URL given");
            if (!/^https?:\/\//i.test(url)) return print("The URL must start with http:// or https://");
            try { G.setWallpaper(url); print("Wallpaper applied."); } catch (e) { print("That URL isn't valid"); }
          },
        },
      },
    },
    theme: { help: "Switch between light and dark", run: () => { G.toggleTheme(); print(`Theme: ${document.documentElement.dataset.theme}`); } },
    history: { help: "Show the commands you entered", run: () => history.forEach((c, i) => print(`${String(i + 1).padStart(4)}  ${c}`)) },
    clear: { help: "Clear the screen", run: () => out.replaceChildren() },
    reboot: { help: "Restart", run: () => G.power.restart() },
    shutdown: { help: "Shut down", run: () => G.power.off() },
    exit: { help: "Close the terminal", run: () => ctx.close() },
  };

  function own(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined; }

  function ip() {
    const row = h("div.term-row", null, "Looking up…");
    out.append(row);
    G.network().then((n) => { row.textContent = n.ip; });
  }

  function run(line) {
    print(h("span.term-prompt", null, "gaurab@g-os:~$"), " " + line);
    const [name, arg, ...rest] = line.trim().split(/\s+/);
    if (name) {
      history.push(line.trim());
      cursor = history.length;
      const cmd = own(commands, name);
      const key = (arg || "").replace(/^-+/, "");
      if (!cmd) print(`${name}: command not found. Try “help”.`);
      else if (arg && cmd.args) own(cmd.args, key) ? cmd.args[key].run(...rest) : print(`${name} does not support ${arg}. Try “man ${name}”.`);
      else cmd.run(arg);
    }
    body.scrollTop = body.scrollHeight;
  }

  function submit(e) {
    e.preventDefault();
    const line = input.value;
    input.value = "";
    run(line);
  }

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      cursor = Math.max(0, Math.min(history.length, cursor + (e.key === "ArrowUp" ? -1 : 1)));
      input.value = history[cursor] || "";
    } else if (e.key === "Tab" && input.value && !e.shiftKey) {
      e.preventDefault();
      const hits = Object.keys(commands).filter((c) => c.startsWith(input.value));
      if (hits.length === 1) input.value = hits[0] + " ";
      else if (hits.length) print(hits.join("  "));
    }
  });

  print("Welcome to G-OS. Type “help” to see what you can do.");
  if (!G.isMobile) setTimeout(() => input.focus(), 50);
  return { focus: () => { if (!G.isMobile) input.focus(); } };
};
