/* Touch-friendly snake for phones. Desktop embeds the original keyboard game. */
G.snake = function (root) {
  const { h } = G;
  const N = 17;
  const canvas = h("canvas.snake-board", { width: 510, height: 510, "aria-label": "Snake game board" });
  const g = canvas.getContext("2d");
  const score = h("b", null, "0");
  const best = h("b", null, G.store.get("snake-best") || "0");
  const overlay = h("button.snake-overlay", { type: "button", onclick: start }, "Tap to play");
  const pad = h("div.snake-pad", null, [["up", 0, -1], ["left", -1, 0], ["right", 1, 0], ["down", 0, 1]].map(([n, x, y]) =>
    h("button." + n, { type: "button", "aria-label": n, onpointerdown: (e) => { e.preventDefault(); turn(x, y); }, html: G.glyph("back") })));
  root.append(h("div.snake", null,
    h("div.snake-score", null, h("span", null, "Score ", score), h("span", null, "Best ", best)),
    h("div.snake-wrap", null, canvas, overlay), pad));

  let snake, dir, queue, food, timer, alive = false;

  function place() {
    do { food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; }
    while (snake.some(([x, y]) => x === food[0] && y === food[1]));
  }
  function start() {
    snake = [[8, 8], [7, 8], [6, 8]]; dir = [1, 0]; queue = []; alive = true;
    score.textContent = "0"; overlay.hidden = true;
    place(); clearInterval(timer); timer = setInterval(step, 140); draw();
  }
  function turn(x, y) {
    if (!alive) return;
    const last = queue[queue.length - 1] || dir;
    if (last[0] + x === 0 && last[1] + y === 0) return;
    if (queue.length < 2) queue.push([x, y]);
  }
  function step() {
    dir = queue.shift() || dir;
    const head = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
    const ate = head[0] === food[0] && head[1] === food[1];
    const body = ate ? snake : snake.slice(0, -1);
    if (head.some((v) => v < 0 || v >= N) || body.some(([x, y]) => x === head[0] && y === head[1])) return over("Game over. Tap to play again");
    snake = [head, ...body];
    if (ate) {
      score.textContent = String(snake.length - 3);
      if (snake.length === N * N) return over("You filled the board! Tap to play again");
      place();
    }
    draw();
  }
  function over(text) {
    alive = false; clearInterval(timer);
    if (+score.textContent > +best.textContent) { best.textContent = score.textContent; G.store.set("snake-best", score.textContent); }
    overlay.textContent = text; overlay.hidden = false;
  }
  function draw() {
    const s = canvas.width / N;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#ff8a65";
    g.beginPath(); g.arc((food[0] + 0.5) * s, (food[1] + 0.5) * s, s * 0.36, 0, 7); g.fill();
    snake.forEach(([x, y], i) => { g.fillStyle = i ? "#58b98a" : "#8ce0b5"; g.fillRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3); });
  }

  let from;
  canvas.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointermove", (e) => {
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    Math.abs(dx) > Math.abs(dy) ? turn(Math.sign(dx), 0) : turn(0, Math.sign(dy));
    from = [e.clientX, e.clientY];
  });
  ["pointerup", "pointercancel"].forEach((t) => canvas.addEventListener(t, () => { from = null; }));

  return {
    pause() { if (alive) { clearInterval(timer); alive = false; overlay.textContent = "Tap to play again"; overlay.hidden = false; } },
    destroy() { clearInterval(timer); },
  };
};
