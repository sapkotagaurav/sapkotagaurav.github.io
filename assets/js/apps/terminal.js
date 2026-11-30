/* Terminal. Each window gets its own session. */
G.terminal = function (root, ctx) {
  const { h } = G;
  const history = [];
  const started = Date.now();
  let cursor = 0;
  let cwd = [];        // path below the home folder
  let stopMatrix = null;

  const out = h("div.term-out");
  const input = h("input.term-input", { type: "text", "aria-label": "Terminal command", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false" });
  const prompt = h("span.term-prompt", null, promptText());
  const form = h("form.term-line", { onsubmit: submit }, prompt, input);
  const body = h("div.term-body", { onclick: () => { if (!String(getSelection())) input.focus(); } }, out, form);
  const chips = h("div.term-chips", null, ["help", "ls", "neofetch", "projects", "fortune", "matrix", "clear"].map((c) =>
    h("button", { type: "button", onclick: () => run(c) }, c)));
  const termEl = h("div.term", null, body, G.isMobile ? chips : null);
  root.append(termEl);

  // Read-only files, built from data.js
  const projectText = (p) => [p.name, `Built with ${p.stack.join(", ")}`, p.github && `GitHub: ${p.github}`, p.preview && `Preview: ${p.preview}`, p.note].filter(Boolean).join("\n");
  const FILES = {
    dir: {
      "about.txt": { text: () => G.data.about.join("\n\n") },
      "contact.txt": { text: () => G.data.social.map((s) => `${s.name}: ${s.handle}`).join("\n") },
      "resume.pdf": { app: "resume" },
      projects: { dir: Object.fromEntries(G.data.projects.map((p) => [p.name.toLowerCase().replace(/\W+/g, "-") + ".md", { text: () => projectText(p) }])) },
      photos: { dir: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`${n}.jpg`, { app: "gallery" }])) },
    },
  };
  const FORTUNES = [
    "It works on my machine, so we are shipping my machine.",
    "The bug is always in the last place you put a TODO.",
    "Mountains are climbed one step at a time. So are stack traces.",
    "You will soon rename a variable and break three tests.",
    "Today's quick fix is tomorrow's architecture.",
    "Read the error message again, slowly this time.",
    "A good commit message is a gift to a tired future you.",
    "Coffee first, then concurrency.",
  ];

  const print = (...nodes) => { out.append(h("div.term-row", null, ...nodes)); };
  const link = (text, url) => h("a", { href: url, target: "_blank", rel: "noopener" }, text);
  const list = (rows) => rows.forEach(([a, b]) => out.append(h("div.term-row.term-pair", null, h("b", null, a.padEnd(14)), b)));
  const openApp = (id) => { print(`Opening ${G.app(id).name}…`); G.open(id); };
  const visit = (s) => { print(`Opening ${s.name}: `, link(s.handle, s.url)); window.open(s.url, "_blank", "noopener"); };
  const wall = (id) => { G.setWallpaper(G.wallpapers.find((w) => w.id === id).src); print("Wallpaper applied."); };

  const commands = {
    help: {
      help: "List all commands",
      run() {
        Object.entries(GROUPS).forEach(([title, names]) => {
          print(h("span.term-head", null, title));
          list(names.map((c) => [c, commands[c].help]));
        });
        print("Use “man <command>” for options." + (G.isMobile ? "" : " Tab completes, ↑ and ↓ recall commands."));
      },
    },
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
      help: "Open an app or file", usage: "open <app or file>", complete: () => [...G.apps.map((x) => x.id), ...names()],
      run(a) {
        if (!a) return print("usage: open <app or file>");
        if (G.app(a)) return openApp(a);
        const f = lookup(a);
        if (!f) return print(`open: ${a}: no such app or file`);
        if (f.node.app) return openApp(f.node.app);
        if (f.node.dir) return print(`open: ${a}: is a directory. Try “ls ${a}”.`);
        print(f.node.text());
      },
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
    pwd: { help: "Print the current directory", run: () => print("/home/gaurab" + cwd.map((d) => "/" + d).join("")) },
    ls: {
      help: "List files", usage: "ls [path]", complete: names,
      run(...a) {
        const path = a.find((x) => !x.startsWith("-"));
        const f = lookup(path || ".");
        if (!f) return print(`ls: ${path}: No such file or directory`);
        if (!f.node.dir) return print(path);
        print(...Object.entries(f.node.dir).flatMap(([n, x]) => [x.dir ? h("b", null, n + "/") : n, "  "]));
      },
    },
    cd: {
      help: "Change the directory", usage: "cd [path]", complete: names,
      run(path) {
        const f = lookup(path || "~");
        if (!f) return print(`cd: ${path}: No such file or directory`);
        if (!f.node.dir) return print(`cd: ${path}: Not a directory`);
        cwd = f.path;
        prompt.textContent = promptText();
      },
    },
    cat: {
      help: "Print a file", usage: "cat <file>", complete: names,
      run(...paths) {
        if (!paths.length) return print("usage: cat <file>");
        paths.forEach((path) => {
          const f = lookup(path);
          if (!f) print(`cat: ${path}: No such file or directory`);
          else if (f.node.dir) print(`cat: ${path}: Is a directory`);
          else if (f.node.app) print(`cat: ${path}: binary file. Try “open ${path}”.`);
          else print(f.node.text());
        });
      },
    },
    tree: {
      help: "Show files as a tree", usage: "tree [path]", complete: names,
      run(path) {
        const f = lookup(path || ".");
        if (!f || !f.node.dir) return print(`tree: ${path}: No such directory`);
        print(path || ".");
        const walk = (dir, pad) => Object.entries(dir).forEach(([n, x], i, all) => {
          const last = i === all.length - 1;
          print(pad + (last ? "└── " : "├── ") + n);
          if (x.dir) walk(x.dir, pad + (last ? "    " : "│   "));
        });
        walk(f.node.dir, "");
      },
    },
    find: {
      help: "Find files by name", usage: "find <text>",
      run(q) {
        if (!q) return print("usage: find <text>");
        let hits = 0;
        const walk = (dir, path) => Object.entries(dir).forEach(([n, x]) => {
          if (n.toLowerCase().includes(q.toLowerCase())) { hits++; print(`${path}/${n}`); }
          if (x.dir) walk(x.dir, `${path}/${n}`);
        });
        walk(FILES.dir, "~");
        if (!hits) print(`No files match “${q}”.`);
      },
    },
    grep: {
      help: "Search text in files", usage: "grep <text> [file]", complete: names,
      run(q, path) {
        if (!q) return print("usage: grep <text> [file]");
        const f = path ? lookup(path) : { node: FILES };
        if (!f) return print(`grep: ${path}: No such file or directory`);
        let hits = 0;
        const walk = (node, name) => {
          if (node.dir) return Object.entries(node.dir).forEach(([n, x]) => walk(x, name ? `${name}/${n}` : n));
          if (!node.text) return;
          node.text().split("\n").forEach((line) => {
            const at = line.toLowerCase().indexOf(q.toLowerCase());
            if (at < 0) return;
            hits++;
            const from = Math.max(0, at - 30), end = at + q.length;
            print(h("b", null, (name || path) + ": "), (from ? "…" : "") + line.slice(from, at), h("span.term-hit", null, line.slice(at, end)), line.slice(end, end + 30) + (line.length > end + 30 ? "…" : ""));
          });
        };
        walk(f.node, path || "");
        if (!hits) print(`No matches for “${q}”.`);
      },
    },
    about: { help: "Read about me", run: () => print(FILES.dir["about.txt"].text()) },
    contact: { help: "Open the Contact app", run: () => openApp("contact") },
    github: { help: "Open my GitHub", run: () => visit(G.data.social.find((s) => s.id === "github")) },
    pulse: { help: "Open Pulse, my music player", run: () => openApp("pulse") },
    echo: { help: "Print text", usage: "echo <text>", run: (...a) => print(a.join(" ")) },
    cal: {
      help: "Show this month",
      run() {
        const now = new Date(), y = now.getFullYear(), m = now.getMonth(), days = new Date(y, m + 1, 0).getDate();
        print(now.toLocaleDateString("en-US", { month: "long", year: "numeric" }));
        print("Su Mo Tu We Th Fr Sa");
        let row = ["   ".repeat(new Date(y, m, 1).getDay())];
        for (let d = 1; d <= days; d++) {
          const text = String(d).padStart(2);
          row.push(d === now.getDate() ? h("span.term-hit", null, text) : text, " ");
          if (new Date(y, m, d).getDay() === 6 || d === days) { print(...row); row = []; }
        }
      },
    },
    uptime: {
      help: "Show how long this terminal has been open",
      run() { const s = Math.floor((Date.now() - started) / 1000); print(`up ${Math.floor(s / 3600)}h ${Math.floor(s / 60) % 60}m ${s % 60}s`); },
    },
    battery: {
      help: "Show battery level",
      run() {
        if (!navigator.getBattery) return print("This browser doesn't share battery information.");
        const row = h("div.term-row", null, "Checking…");
        out.append(row);
        navigator.getBattery().then((b) => { row.textContent = `${Math.round(b.level * 100)}%${b.charging ? ", charging" : ""}`; }, () => { row.textContent = "Battery information is unavailable."; });
      },
    },
    calc: {
      help: "Do some math", usage: "calc <expression>, such as calc (2 + 3) * 4^2",
      run(...a) {
        if (!a.length) return print("usage: calc <expression>");
        try { print(String(+calculate(a.join(" ")).toPrecision(12))); } catch (e) { print(`calc: ${e.message}`); }
      },
    },
    coin: { help: "Flip a coin", run: () => print(Math.random() < 0.5 ? "Heads" : "Tails") },
    roll: {
      help: "Roll dice", usage: "roll [NdS], such as roll 2d6",
      run(a) {
        const m = /^(\d*)d(\d+)$/i.exec(a || "1d6");
        const n = m && +(m[1] || 1), sides = m && +m[2];
        if (!m || n < 1 || n > 50 || sides < 2 || sides > 1000) return print("usage: roll NdS, with 1 to 50 dice of 2 to 1000 sides");
        const r = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sides));
        print(n > 1 ? `${r.join(" + ")} = ${r.reduce((x, y) => x + y)}` : String(r[0]));
      },
    },
    fortune: { help: "Get some developer wisdom", run: () => print(pick(FORTUNES)) },
    cowsay: {
      help: "Make a yak talk", usage: "cowsay [text]",
      run(...a) {
        const lines = [];
        (a.join(" ") || pick(FORTUNES)).split(/\s+/).forEach((w) => {
          const word = w.slice(0, 30), last = lines.length - 1;
          if (last >= 0 && (lines[last] + " " + word).length <= 30) lines[last] += " " + word;
          else lines.push(word);
        });
        const width = Math.max(...lines.map((l) => l.length));
        print(h("pre.term-art", null, [" " + "_".repeat(width + 2), ...lines.map((l) => `| ${l.padEnd(width)} |`), " " + "-".repeat(width + 2),
          "    \\   (__)", "     \\  (oo)\\_______", "        (__)\\~~~~~~~)\\", "           ||~~~~w|", "           ||    ||"].join("\n")));
      },
    },
    matrix: { help: "Fall into the code (any key or tap exits)", run: matrix },
    sudo: { help: "Ask for more power", run: () => print("gaurab is not in the sudoers file. Nice try.") },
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
    theme: {
      help: "Switch between light and dark", usage: "theme [light|dark]", complete: () => ["light", "dark"],
      run(a) {
        const want = (a || "").replace(/^-+/, "");
        if (want && want !== "light" && want !== "dark") return print("usage: theme [light|dark]");
        want ? G.setTheme(want) : G.toggleTheme();
        print(`Theme: ${document.documentElement.dataset.theme}`);
      },
    },
    history: { help: "Show the commands you entered", run: () => history.forEach((c, i) => print(`${String(i + 1).padStart(4)}  ${c}`)) },
    clear: { help: "Clear the screen", run: () => out.replaceChildren() },
    reboot: { help: "Restart", run: () => G.power.restart() },
    shutdown: { help: "Shut down", run: () => G.power.off() },
    exit: { help: "Close the terminal", run: () => ctx.close() },
  };

  const GROUPS = {
    "About me": ["about", "whoami", "gaurab", "projects", "pulse", "resume", "social", "contact", "github"],
    "Files": ["ls", "cd", "pwd", "cat", "tree", "find", "grep"],
    "System": ["apps", "open", "neofetch", "uname", "hostname", "ip", "battery", "uptime", "date", "cal", "wallpaper", "theme", "reboot", "shutdown"],
    "Fun": ["fortune", "cowsay", "coin", "roll", "matrix", "sudo"],
    "Terminal": ["help", "man", "echo", "calc", "history", "clear", "exit"],
  };
  const ALIASES = { "?": "help", ll: "ls", dir: "ls", cls: "clear", quit: "exit", "cd..": "cd .." };

  function promptText() { return `gaurab@g-os:~${cwd.map((d) => "/" + d).join("")}$`; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /** Resolve a path against the current directory. Returns { path, node } or null. */
  function lookup(path) {
    let at = /^(~|\/)/.test(path) ? [] : [...cwd];
    const parts = path.replace(/^\/home\/gaurab(?=\/|$)/, "").replace(/^~/, "").split("/");
    for (const part of parts) {
      if (!part || part === ".") continue;
      if (part === "..") at.pop(); else at = [...at, part];
      if (!nodeAt(at)) return null;
    }
    return { path: at, node: nodeAt(at) };
  }
  function nodeAt(path) { return path.reduce((n, p) => (n && n.dir ? own(n.dir, p) : undefined), FILES); }

  /** Path suggestions for what has been typed so far. */
  function names(typed = "") {
    const cut = typed.lastIndexOf("/") + 1;
    const f = lookup(typed.slice(0, cut) || ".");
    return f && f.node.dir ? Object.entries(f.node.dir).map(([n, x]) => typed.slice(0, cut) + n + (x.dir ? "/" : "")) : [];
  }

  /** Arithmetic parser, so nothing typed is ever run as code. */
  function calculate(text) {
    const tokens = text.match(/\d+\.?\d*|\.\d+|\S/g) || [];
    let i = 0;
    const fail = () => { throw new Error("I can't work that out. Use numbers and + - * / % ^ ( )"); };
    const atom = () => {
      const t = tokens[i++];
      if (t === "(") { const v = sum(); if (tokens[i++] !== ")") fail(); return v; }
      if (!/^[\d.]/.test(t || "") || !Number.isFinite(+t)) fail();
      return +t;
    };
    const unary = () => {
      if (tokens[i] === "-") { i++; return -unary(); }
      const base = atom();
      if (tokens[i] !== "^") return base;
      i++;
      return base ** unary();
    };
    const product = () => {
      let v = unary();
      while (/^[*/%]$/.test(tokens[i] || "")) {
        const op = tokens[i++], r = unary();
        if (op !== "*" && r === 0) throw new Error("division by zero");
        v = op === "*" ? v * r : op === "/" ? v / r : v % r;
      }
      return v;
    };
    function sum() {
      let v = product();
      while (tokens[i] === "+" || tokens[i] === "-") v = tokens[i++] === "+" ? v + product() : v - product();
      return v;
    }
    if (tokens.length > 200) throw new Error("that expression is too long");
    const v = sum();
    if (i < tokens.length) fail();
    if (!Number.isFinite(v)) throw new Error("the result is too large or undefined");
    return v;
  }

  function matrix() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return print("Skipped because your device is set to reduce motion.");
    const canvas = h("canvas.term-matrix", { "aria-hidden": "true", width: termEl.clientWidth, height: termEl.clientHeight });
    const g = canvas.getContext("2d"), size = 16;
    const drops = Array.from({ length: Math.ceil(canvas.width / size) }, () => Math.random() * -30);
    g.font = `${size}px monospace`;
    g.fillStyle = "#16131d";
    g.fillRect(0, 0, canvas.width, canvas.height);
    const timer = setInterval(() => {
      g.fillStyle = "rgba(22, 19, 29, .12)";
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = "#8ce0b5";
      drops.forEach((y, x) => {
        g.fillText(pick("01<>{}[]()=+*/;:$#&GOS"), x * size, y * size);
        drops[x] = y * size > canvas.height && Math.random() > 0.96 ? 0 : y + 1;
      });
    }, 55);
    const onKey = (e) => { e.preventDefault(); e.stopPropagation(); stopMatrix(); };
    stopMatrix = () => {
      clearInterval(timer);
      canvas.remove();
      input.removeEventListener("keydown", onKey, true);
      stopMatrix = null;
      if (!G.isMobile) input.focus();
    };
    canvas.addEventListener("click", () => stopMatrix && stopMatrix());
    input.addEventListener("keydown", onKey, true);
    termEl.append(canvas);
    if (!G.isMobile) input.focus();
  }

  function own(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined; }

  function ip() {
    const row = h("div.term-row", null, "Looking up…");
    out.append(row);
    G.network().then((n) => { row.textContent = n.ip; });
  }

  function run(line) {
    print(h("span.term-prompt", null, promptText()), " " + line);
    let text = line.trim();
    if (text === "!!") {
      text = history[history.length - 1] || "";
      print(text || "No previous command.");
    }
    if (text) history.push(text);
    const first = text.split(/\s+/)[0];
    if (own(ALIASES, first)) text = ALIASES[first] + text.slice(first.length);
    const [name, arg, ...rest] = text.split(/\s+/);
    if (name) {
      cursor = history.length;
      const cmd = own(commands, name);
      const key = (arg || "").replace(/^-+/, "");
      if (!cmd) print(`${name}: command not found. Try “help”.`);
      else if (arg && cmd.args) own(cmd.args, key) ? cmd.args[key].run(...rest) : print(`${name} does not support ${arg}. Try “man ${name}”.`);
      else cmd.run(...(arg === undefined ? [] : [arg, ...rest]));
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
      complete();
    } else if (e.ctrlKey && e.key === "l") {
      e.preventDefault();
      out.replaceChildren();
    } else if (e.ctrlKey && e.key === "c" && input.selectionStart === input.selectionEnd) {
      e.preventDefault();
      print(h("span.term-prompt", null, promptText()), ` ${input.value}^C`);
      input.value = "";
    }
  });

  function complete() {
    const words = input.value.split(" ");
    const typed = words[words.length - 1];
    const cmd = words.length > 1 ? own(commands, words[0]) : null;
    const options = words.length === 1 ? Object.keys(commands)
      : !cmd ? []
      : words[0] === "man" ? Object.keys(commands)
      : cmd.args ? Object.keys(cmd.args).map((k) => "--" + k)
      : cmd.complete ? cmd.complete(typed) : [];
    const hits = options.filter((o) => o.startsWith(typed));
    if (!hits.length) return;
    let shared = hits[0];
    while (!hits.every((o) => o.startsWith(shared))) shared = shared.slice(0, -1);
    words[words.length - 1] = shared + (hits.length === 1 && !shared.endsWith("/") ? " " : "");
    input.value = words.join(" ");
    if (hits.length > 1 && shared === typed) { print(hits.join("  ")); body.scrollTop = body.scrollHeight; }
  }

  print("Welcome to G-OS. Type “help” to see what you can do.");
  if (!G.isMobile) setTimeout(() => input.focus(), 50);
  return {
    focus: () => { if (!G.isMobile) input.focus(); },
    pause: () => stopMatrix && stopMatrix(),
    destroy: () => stopMatrix && stopMatrix(),
  };
};
