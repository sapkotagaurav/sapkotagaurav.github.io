/* Month calendar, used as an app and in the desktop clock popover. */
G.calendar = function (root) {
  const { h } = G;
  let shown = new Date();
  const title = h("h2", { "aria-live": "polite" });
  const grid = h("div.cal-grid");

  function render() {
    const y = shown.getFullYear(), m = shown.getMonth(), today = new Date().toDateString();
    title.textContent = shown.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    grid.replaceChildren(...["S", "M", "T", "W", "T", "F", "S"].map((d) => h("span.cal-head", null, d)));
    const first = new Date(y, m, 1).getDay();
    for (let i = 0; i < 42; i++) {
      const d = new Date(y, m, 1 - first + i);
      const cls = (d.getMonth() !== m ? ".other" : "") + (d.toDateString() === today ? ".today" : "");
      grid.append(h("span.cal-day" + cls, null, String(d.getDate())));
    }
  }
  const move = (n) => () => { shown = new Date(shown.getFullYear(), shown.getMonth() + n, 1); render(); };

  root.append(h("div.calendar", null,
    h("header", null, title,
      h("button.text-btn", { type: "button", onclick: () => { shown = new Date(); render(); } }, "Today"),
      G.iconButton("back", "Previous month", move(-1)),
      G.iconButton("next", "Next month", move(1))),
    grid));
  render();
};
