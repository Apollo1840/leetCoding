(() => {
  const lessons = [...document.querySelectorAll("main [data-lesson]")];
  const badges = document.getElementById("bfs-methodology");
  const chapterLinks = document.querySelectorAll("[data-bfs-chapter]");
  const tocs = document.querySelectorAll("[data-bfs-toc]");

  function highlight(link, active, value = "location") {
    if (active) link.setAttribute("aria-current", value);
    else link.removeAttribute("aria-current");
  }

  function navigate() {
    const target = document.getElementById(location.hash.slice(1));
    const current = target?.closest("[data-lesson]")
      ?? (target === badges ? lessons.find((lesson) => lesson.dataset.bfsGroup === badges.id) : lessons[0]);
    const group = current.dataset.bfsGroup;
    const section = target?.closest(".lesson-section");
    for (const lesson of lessons) lesson.hidden = lesson !== current;
    badges.hidden = group !== badges.id;
    for (const link of badges.querySelectorAll("a")) highlight(link, link.hash === `#${current.id}`, "true");
    for (const link of chapterLinks) {
      const active = link.hash === `#${group ?? current.id}`;
      link.classList.toggle("tree-active", active);
      highlight(link, active);
      if (active && link.closest("details")) link.closest("details").open = true;
    }
    for (const toc of tocs) {
      toc.hidden = toc.dataset.bfsToc !== current.id;
      for (const link of toc.querySelectorAll("a")) highlight(link, !toc.hidden && link.hash === `#${section?.id}`);
    }
    document.title = `${current.querySelector("h1").textContent} · TS · 观解 · Guanjie`;
    (target === current && group ? badges : target)?.scrollIntoView();
  }
  window.addEventListener("hashchange", navigate);
  navigate();

  // Diagrams use fixed lesson inputs. Every step shows a snapshot of the algorithm state.
  const demos = new Map();
  const one = (name, frames) => demos.set(name, [{ frames }]);
  const frame = (title, note, view, jump) => ({ title, note, view, jump });
  const chip = (text, state = "") => `<span class="bfs-chip ${state}">${text}</span>`;
  const chips = (items) => `<div class="bfs-chips">${items.join("") || '<span class="bfs-empty">空</span>'}</div>`;
  const panel = (name, body) => `<div class="bfs-panel"><span class="bfs-label">${name}</span>${body}</div>`;
  const pair = (...items) => `<div class="bfs-pair">${items.join("")}</div>`;
  const stats = (...items) => `<div class="bfs-stats">${items.join("")}</div>`;
  const coordinates = (i, width) => `${Math.floor(i / width)},${i % width}`;
  const tickets = (items, text = (item) => item, duplicate = () => false) => chips(items.map((item, i) =>
    chip(text(item), duplicate(item) ? "is-error" : i === 0 ? "is-active" : "is-frontier")));
  function rail(current, next, text = (item) => item) {
    return `<div class="bfs-rail">
      <div class="bfs-lane"><span class="bfs-label">本层待出队 <small>· 左侧先取</small></span>${tickets(current, text)}</div>
      <span class="bfs-fence" aria-hidden="true"></span>
      <div class="bfs-lane"><span class="bfs-label">下一层 <small>· 从右追加</small></span>${chips(next.map((item) => chip(text(item), "is-frontier")))}</div>
    </div>`;
  }

  function grid(rows, cols, display, width = null) {
    return `<div class="bfs-grid" style="--cols:${cols};--grid-width:${width ?? Math.min(35, 5.15 * cols)}rem">
      ${Array.from({ length: rows * cols }, (_, i) => {
        const { value, note = "", tone = "", lines = "" } = display(i);
        return `<span class="bfs-cell ${tone}" style="--delay:${(i % cols) * 17}ms">${value}${note ? `<small>${note}</small>` : ""}${lines}</span>`;
      }).join("")}
    </div>`;
  }

  function neighbors(i, rows, cols) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    return [
      ...(row + 1 < rows ? [i + cols] : []), ...(row > 0 ? [i - cols] : []),
      ...(col + 1 < cols ? [i + 1] : []), ...(col > 0 ? [i - 1] : [])
    ];
  }

  function wave(rows, cols, starts, canEnter) {
    let current = [...new Set(starts)];
    const distance = new Map(current.map((i) => [i, 0]));
    const steps = [];
    let depth = 0;
    while (current.length) {
      const next = [];
      steps.push({ current, distance: new Map(distance), depth });
      for (const pos of current) {
        for (const neighbor of neighbors(pos, rows, cols)) {
          if (distance.has(neighbor) || !canEnter(neighbor, pos)) continue;
          distance.set(neighbor, depth + 1);
          next.push(neighbor);
        }
      }
      current = next;
      depth += 1;
    }
    return steps;
  }

  function coast(rows, cols, match) {
    return Array.from({ length: rows * cols }, (_, i) => i).filter((i) =>
      match(Math.floor(i / cols), i % cols));
  }

  function graph(places, edges, display, edgeTone = () => "base", directed = false, band = null) {
    const wires = edges.map(([a, b]) => [a, b, edgeTone(a, b)].join(":")).join(",");
    return `<div class="bfs-map" data-bfs-map>
      <span class="bfs-sr-only">${directed ? "有向边" : "相邻节点"}：${edges.map(([a, b]) => `${a} ${directed ? "指向" : "连到"} ${b}`).join("，")}</span>
      ${band ? `<div class="bfs-depth-band" style="--y:${band.y}%"><small>第 ${band.level} 层</small></div>` : ""}
      <canvas aria-hidden="true" data-edges="${wires}" data-directed="${directed}"></canvas>
      ${Object.entries(places).map(([id, [x, y]]) => {
        const { text = id, note = "", tone = "" } = display(id);
        return `<span data-bfs-node="${id}" class="bfs-node ${tone}" style="--x:${x}%;--y:${y}%">${text}${note ? `<small>${note}</small>` : ""}</span>`;
      }).join("")}
    </div>`;
  }

  function draw(container) {
    const canvas = container.querySelector("canvas");
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(bounds.width * scale);
    canvas.height = Math.round(bounds.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(scale, scale);
    const targets = new Map([...container.querySelectorAll("[data-bfs-node]")].map((node) =>
      [node.dataset.bfsNode, node.getBoundingClientRect()]));
    const colors = { base: "#9bb0ce", active: "#ac651c", visited: "#197e70", error: "#b34d65", cut: "#a7b3c5" };
    for (const link of canvas.dataset.edges.split(",").filter(Boolean)) {
      const [a, b, tone] = link.split(":");
      const start = targets.get(a);
      const end = targets.get(b);
      const x = start.left - bounds.left + start.width / 2;
      const y = start.top - bounds.top + start.height / 2;
      const dx = end.left - bounds.left + end.width / 2 - x;
      const dy = end.top - bounds.top + end.height / 2 - y;
      const distance = Math.hypot(dx, dy);
      if (!distance) continue;
      const ux = dx / distance;
      const uy = dy / distance;
      const pad = Math.min((end.width / 2 + 3) / Math.abs(ux), (end.height / 2 + 3) / Math.abs(uy));
      const endX = x + dx - ux * pad, endY = y + dy - uy * pad;
      ctx.strokeStyle = ctx.fillStyle = colors[tone];
      ctx.lineWidth = tone === "base" || tone === "cut" ? 1.5 : 3;
      ctx.setLineDash(tone === "cut" ? [4, 3] : []);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      if (canvas.dataset.directed === "true") {
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(endX - ux * 7 - uy * 4, endY - uy * 7 + ux * 4);
        ctx.lineTo(endX - ux * 7 + uy * 4, endY - uy * 7 - ux * 4);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function queueComparison(markOnEnqueue) {
    const layout = { A: [15, 52], B: [46, 24], C: [46, 79], D: [81, 52] };
    const edges = [["A", "B"], ["A", "C"], ["B", "D"], ["C", "D"]];
    const queue = [{ node: "A", depth: 0 }];
    const done = new Set();
    const marked = new Set(markOnEnqueue ? ["A"] : []);
    const parent = new Map();
    const frames = [];
    function render(title, note, active, inspected = [], level = 0, jump) {
      const board = graph(layout, edges, (node) => ({
        note: done.has(node) ? "已出队" : queue.some((item) => item.node === node) ? "已入队" : "",
        tone: node === active ? "is-active" : queue.filter((item) => item.node === node).length > 1 ? "is-error"
          : done.has(node) ? "is-visited" : queue.some((item) => item.node === node) ? "is-frontier" : ""
      }), (a, b) => a === active && inspected.includes(b)
        ? parent.get(b) === a || !marked.has(b) ? "active" : "cut"
        : parent.get(b) === a ? "visited" : "base", true);
      const text = ({ node, depth }) => `${node} <small>d=${depth}</small>`;
      const count = queue.filter((item) => item.node === "D").length;
      frames.push(frame(title, note, board + rail(queue.filter((item) => item.depth === level),
        queue.filter((item) => item.depth > level), text)
        + stats(chip(`D 的待处理票：${count}`, count > 1 ? "is-error" : "is-frontier"),
          chip(`登记表：${[...marked].join("、") || "空"}`, "is-visited")), jump));
    }

    render("第 0 层从 A 开始", markOnEnqueue ? "A 在入队时就登记，队列只存已发现的状态。" : "A 已经入队，但登记表要等到弹出时才写入。");
    while (queue.length) {
      const { node, depth } = queue.shift();
      if (!markOnEnqueue && marked.has(node)) {
        render(`弹出重复的 ${node}`, "这一张票已经过时。要先检查登记表、跳过重复，否则会再次扩展同一节点。", node, [], depth, "跳过重复票");
        continue;
      }
      marked.add(node);
      done.add(node);
      const inspected = edges.filter(([a]) => a === node).map(([, b]) => b);
      const added = [];
      for (const next of inspected) {
        if (marked.has(next)) continue;
        queue.push({ node: next, depth: depth + 1 });
        if (markOnEnqueue) marked.add(next);
        if (!parent.has(next)) parent.set(next, node);
        added.push(next);
      }
      if (node === "C") {
        render("第二条路也指向 D", markOnEnqueue ? "B 发现 D 时已登记。C 检查时直接跳过，因此 D 仍只有一张待处理票。"
          : "D 还排在队伍里，登记表却没有它。C 再添一张 D 票。", node, inspected, depth, "两条路汇合");
      } else {
        render(`弹出 ${node} · 第 ${depth} 层`, added.length ? `发现 ${added.join("、")}，放到下一层区段。分隔带左边仍是本轮剩下的节点。`
          : "没有新邻居。下次从队首继续，队列按层向前推进。", node, inspected, depth);
      }
    }
    return frames;
  }
  demos.set("queue", [
    { label: "入队时标记 · 推荐模板", frames: queueComparison(true) },
    { label: "出队时标记 · 对照", frames: queueComparison(false) }
  ]);

  {
    const colors = [1,1,1, 1,1,0, 1,0,1];
    const rows = 3, cols = 3, start = 4;
    const steps = wave(rows, cols, [start], (i) => colors[i] === colors[start]);
    one("fill", steps.map(({ current, distance, depth }) => frame(`染色推进到第 ${depth} 层`,
      depth === steps.length - 1 ? "染色到此停止。右下角虽同为 1，却只有斜角近邻，因此仍保留 1。"
        : "只要新邻居和起点原色相同，就先改色，再把它送入队尾。",
      grid(rows, cols, (i) => ({
        value: distance.has(i) ? 2 : colors[i],
        note: i === start ? "起点" : i === 8 ? "仅斜接" : distance.has(i) ? `d=${distance.get(i)}` : "",
        tone: current.includes(i) ? "is-frontier is-wave" : distance.has(i) ? "is-visited" : colors[i] ? "is-land" : "is-water"
      }), 18) + panel("这一层的队列 · 行,列", tickets(current, (i) => coordinates(i, cols))))));
  }

  function islandTrace(mode) {
    const tiles = ["110001","100001","000000","011100","011000"].join("");
    const rows = 5, cols = 6;
    const visited = new Set();
    let count = 0;
    let best = 0;
    const frames = [];
    function render(title, note, seed, active, current = [], amount = 0) {
      const shape = grid(rows, cols, (i) => ({
        value: i === seed ? "●" : visited.has(i) ? "·" : tiles[i] === "1" ? "▦" : "·",
        note: i === seed ? "起点" : "",
        tone: current.includes(i) ? "is-frontier is-wave" : active.has(i) ? "is-visited" : visited.has(i) ? "is-erased" : tiles[i] === "1" ? "is-land" : "is-water"
      }));
      const counters = mode === "count" ? stats(chip(`BFS 启动 ${count} 次`, "is-active"), chip("每座岛只加一次"))
        : stats(chip(`当前岛 ${amount} 格`, "is-frontier"), chip(`历史最大 ${best}`, "is-visited"));
      frames.push(frame(title, note, shape + counters + panel("当前扩张队列 · 行,列", tickets(current, (i) => coordinates(i, cols)))));
    }
    render("从地图左上开始扫描", "碰到尚未清除的陆地才打开新的 BFS。数岛屿看启动次数，数面积看每轮吞掉几格。", -1, new Set());
    for (let i = 0; i < tiles.length; i += 1) {
      if (tiles[i] !== "1" || visited.has(i)) continue;
      count += 1;
      const steps = wave(rows, cols, [i], (neighbor) => tiles[neighbor] === "1" && !visited.has(neighbor));
      const batch = steps.at(-1).distance;
      for (const { current, distance } of steps) {
        for (const cell of current) visited.add(cell);
        render(`第 ${count} 座岛 · ${distance.size === 1 ? "打开一个新队列" : "沿陆地扩张"}`,
          distance.size === 1 ? `外层首次扫到 (${coordinates(i, cols)})，标记起点并入队。`
            : "同一座岛的陆地继续入队。外层扫描还没有开启下一座岛。", i, distance, current, distance.size);
      }
      best = Math.max(best, batch.size);
      render(`第 ${count} 座岛已清完`, `本轮共覆盖 ${batch.size} 格，外层接着找尚未处理的陆地。`, i, batch, [], batch.size);
    }
    render(mode === "count" ? `岛屿数 = ${count}` : `最大面积 = ${best}`, "所有陆地都处理过了，剩下的队列为空。", -1, new Set());
    return frames;
  }
  demos.set("islands", [
    { label: "200 · 数启动次数", frames: islandTrace("count") },
    { label: "695 · 量最大面积", frames: islandTrace("area") }
  ]);

  {
    const tiles = ["0100","1110","0100","0110"].join("");
    const rows = 4, cols = 4;
    const queue = [1];
    const seen = new Set(queue);
    const skipped = new Map();
    const frames = [];
    let total = 0;
    while (queue.length) {
      const i = queue.shift();
      const r = Math.floor(i / cols), c = i % cols;
      const exposed = [];
      for (const [dr, dc, side] of [[0,-1,"left"],[0,1,"right"],[-1,0,"top"],[1,0,"bottom"]]) {
        const nr = r + dr, nc = c + dc, j = nr * cols + nc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || tiles[j] === "0") exposed.push(side);
        else if (!seen.has(j)) {
          seen.add(j);
          queue.push(j);
        }
      }
      total += exposed.length;
      skipped.set(i, exposed);
      const map = grid(rows, cols, (j) => ({
        value: tiles[j] === "0" ? "·" : skipped.has(j) ? "−1" : "1",
        note: i === j ? "当前格" : "",
        tone: i === j ? "is-active" : skipped.has(j) ? "is-visited" : seen.has(j) ? "is-frontier" : tiles[j] === "1" ? "is-land" : "is-water",
        lines: (skipped.get(j) ?? []).map((side) =>
          `<i aria-hidden="true" class="bfs-edge-line ${side} ${j === i ? "is-new" : ""}"></i>`).join("")
      }), 22);
      frames.push(frame(queue.length ? `描边 +${exposed.length} · 累计 ${total}` : `海岸线闭合 · 周长 ${total}`,
        exposed.length ? `当前格有 ${exposed.length} 条边接海水或网格外。内部的共边不计，已标记的 −1 仍视为陆地。`
          : "当前格四边都接陆地，周长不变。",
        map + pair(panel("已描出的外露边", stats(chip(total, "is-active"))),
          panel("等待检查的陆地 · 行,列", tickets(queue, (j) => coordinates(j, cols))))));
    }
    one("perimeter", frames);
  }

  {
    const tiles = ["110000","110010","000110","100000","110000"].join("");
    const rows = 5, cols = 6;
    const seeds = coast(rows, cols, (r, c) => (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) && tiles[r * cols + c] === "1");
    const steps = wave(rows, cols, seeds, (i) => tiles[i] === "1");
    const land = [...tiles].filter((tile) => tile === "1").length;
    const show = (distance, current = [], finish = false) => grid(rows, cols, (i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const edge = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
      const pending = tiles[i] === "1" && !distance.has(i);
      return {
        value: current.includes(i) ? "↗" : pending ? "▦" : "·",
        note: seeds.includes(i) ? "出口" : finish && pending ? "飞地" : "",
        tone: current.includes(i) ? "is-frontier is-wave" : distance.has(i) ? "is-erased" : pending ? (finish ? "is-active" : "is-land")
          : edge ? "is-water is-shore" : "is-water"
      };
    });
    const frames = steps.map(({ distance, current, depth }) => frame(depth === 0 ? "所有边界陆地同时标记" : `逆向扩张第 ${depth} 层`,
      "这一次只沿陆地行进。凡是能被出口波前碰到的格子，都有一条路走到边界。", show(distance, current)
        + panel("本层已确认能出界的陆地", tickets(current, (i) => coordinates(i, cols)))));
    const last = steps.at(-1).distance;
    frames.push(frame(`剩下 ${land - last.size} 格飞地`, "波前耗尽后，仍是陆地的格子无法经四邻接走到边界。", show(last, [], true), "看剩余飞地"));
    one("enclaves", frames);
  }

  function compareCousins(x, y) {
    const layout = { "1": [50, 18], "2": [30, 50], "3": [70, 50], "4": [14, 82], "5": [40, 82], "6": [61, 82], "7": [86, 82] };
    const edges = [["1","2"],["1","3"],["2","4"],["2","5"],["3","6"],["3","7"]];
    const levels = [["1"],["2","3"],["4","5","6","7"]];
    const frames = [];
    const visited = new Set(["1"]);
    for (const [d, current] of levels.entries()) {
      const potential = edges.filter(([u]) => current.includes(u));
      const next = potential.map(([, v]) => v);
      const records = potential.filter(([, child]) => [x, y].includes(child));
      for (const node of next) visited.add(node);
      const board = graph(layout, edges, (node) => ({
        tone: records.some(([, value]) => value === node) ? "is-active" : current.includes(node) ? "is-frontier"
          : visited.has(node) ? "is-visited" : "",
        note: [x, y].includes(node) ? "目标" : ""
      }), (a, b) => records.some(([u, v]) => u === a && v === b) ? "active" : "base",
      false, { y: [18,50,82][d], level: d });
      const snapshot = board + rail([], next)
        + panel("本轮发现的目标 ← 父节点", chips(records.map(([parent, child]) => chip(`${child} ← ${parent}`, "is-active"))));
      if (records.length) {
        const result = records.length === 2 && records[0][0] !== records[1][0];
        frames.push(frame(result ? "同一层，来自不同父节点" : records.length === 1 ? "只发现一个目标，深度不同" : "同层但来自同一个父节点",
          records.length === 2 ? `第 ${d} 层的父节点全部处理完。比较第 ${d + 1} 层的两条父子连线，返回 ${result ? "True" : "False"}。`
            : `第 ${d + 1} 层只找到 ${records[0][1]}。另一目标在不同深度，返回 False。`, snapshot, "看判定"));
        break;
      }
      frames.push(frame(`层窗停在第 ${d} 层`, `扩展这一层所有父节点后，下一层有 ${next.length} 个节点，然后移动层窗。`, snapshot));
    }
    return frames;
  }
  demos.set("cousins", [["4","6","同层异父"],["4","5","同层同父"],["2","6","不同层"]].map(([a,b,label]) => ({
    label: `${a} 和 ${b} · ${label}`, frames: compareCousins(a,b)
  })));

  function distanceTrace(starts) {
    const rows = 5, cols = 6;
    const steps = wave(rows, cols, starts, () => true);
    const max = steps.at(-1).depth;
    return steps.map(({ current, distance, depth }) => frame(depth === max ? `最后抵达 · 最大最近距离 ${max}` : `灯塔波前 · d=${depth}`,
      depth === 0 ? "每个陆地都以 0 为距离同时排队，谁都不比其他起点早出发。"
        : depth === max ? "最后亮起的海格离最近的陆地最远。答案取这些格子的距离。"
          : "已经写入距离的海格无需重新比较，它第一次收到的信号已经是最短距离。",
      grid(rows, cols, (i) => ({
        value: distance.get(i) ?? "·",
        note: starts.includes(i) ? "陆地" : depth === max && current.includes(i) ? "最远" : "",
        tone: starts.includes(i) ? "is-land" : current.includes(i) ? "is-frontier is-wave" : distance.has(i) ? "is-visited" : "is-water"
      })) + stats(chip(`当前波前 d=${depth}`, "is-frontier"), chip(`已抵达 ${distance.size} / ${rows * cols}`)),
      depth === max ? "直达最远一圈" : undefined));
  }
  demos.set("distance", [
    { label: "三个起点", frames: distanceTrace([1, 18, 23]) },
    { label: "单起点对照", frames: distanceTrace([1]) }
  ]);

  {
    const tiles = ["1100000","1100011","0100001","0000000","0000000"].join("");
    const rows = 5, cols = 7;
    const islandSearch = wave(rows, cols, [0], (i) => tiles[i] === "1");
    const firstIsland = islandSearch.at(-1).distance;
    const secondIsland = [...tiles].flatMap((value, i) => value === "1" && !firstIsland.has(i) ? [i] : []);
    const distances = new Map([...firstIsland.keys()].map((i) => [i, 0]));
    const previous = new Map();
    const frames = [];
    function show(seen, current, path = [], hit = null) {
      return grid(rows, cols, (i) => {
        const onBridge = path.includes(i);
        const landA = firstIsland.has(i);
        const landB = secondIsland.includes(i);
        const fresh = current.includes(i);
        const known = seen.has(i);
        const label = i === hit ? "触岸" : landA && known ? "岛 A" : landB ? "岛 B" : onBridge ? "铺桥" : "";
        const value = landA || landB ? "▦" : (seen.get(i) ?? "·");
        const tone = onBridge ? "is-bridge" : landB ? (i === hit ? "is-active is-target" : "is-land")
          : fresh ? "is-frontier is-wave" : known ? "is-visited" : landA ? "is-land" : "is-water";
        return { value, note: label, tone };
      });
    }
    for (const { current, distance, depth } of islandSearch) {
      frames.push(frame(`阶段一 · 标出岛 A 的第 ${depth} 圈`, "只走陆地。等整座岛被识别，再让这些陆地一起向外扩张。",
        show(distance, current) + stats(chip(`已识别 ${distance.size} 格岛 A`, "is-visited"))));
    }
    let current = [...distances.keys()];
    let depth = 0;
    let hit = null;
    while (current.length && hit === null) {
      frames.push(frame(depth === 0 ? "阶段二 · 岛 A 整批进入第 0 层" : `海面推进到翻 ${depth} 格的波前`,
        depth === 0 ? "每块岛 A 陆地的初始翻格代价都是 0，离对岸最近的出发点由 BFS 决定。"
          : "数字表示翻过多少格水。当前层耗尽后才进入下一层。",
        show(distances, current) + stats(chip(`翻格数 ${depth}`, "is-frontier"), chip(`波前 ${current.length} 格`)),
        depth === 0 ? "整岛一起出发" : undefined));
      const next = [];
      for (const i of current) {
        for (const neighbor of neighbors(i, rows, cols)) {
          if (distances.has(neighbor)) continue;
          previous.set(neighbor, i);
          if (tiles[neighbor] === "1") {
            hit = neighbor;
            break;
          }
          distances.set(neighbor, depth + 1);
          next.push(neighbor);
        }
        if (hit !== null) break;
      }
      if (hit !== null) {
        const path = [];
        let i = previous.get(hit);
        while (!firstIsland.has(i)) {
          path.unshift(i);
          i = previous.get(i);
        }
        frames.push(frame(`首次触岸 · 最短桥翻 ${path.length} 格`,
          "沿前驱回放木色格。两个岛的岸边本来就是陆地，桥长只数木色水格。",
          show(new Map([...distances].filter(([, d]) => d <= depth)), [], path, hit)
            + panel("这一条最短桥 · 要翻的行,列", chips(path.map((pos) => chip(coordinates(pos, cols), "is-bridge")))),
          "回放最短桥"));
        break;
      }
      current = next;
      depth += 1;
    }
    one("bridge", frames);
  }

  function reachTrace(destination) {
    const layout = { "0": [13,51], "1": [34,24], "2": [36,77], "3": [58,51], "4": [77,28], "5": [88,72] };
    const edges = [["0","1"],["0","2"],["1","2"],["1","3"],["2","3"],["4","5"]];
    const queue = ["0"];
    const seen = new Set(queue);
    const parent = new Map();
    const frames = [];
    function show(title, note, current, path = []) {
      const board = graph(layout, edges, (node) => ({
        note: node === destination ? "目标" : node === "0" ? "起点" : "",
        tone: `${node === current ? "is-active" : queue.includes(node) ? "is-frontier" : seen.has(node) ? "is-visited" : ""} ${node === destination ? "is-target" : ""}`
      }), (a, b) => path.includes(a) && path.includes(b) && Math.abs(path.indexOf(a) - path.indexOf(b)) === 1 ? "active"
        : parent.get(b) === a || parent.get(a) === b ? "visited" : "base");
      frames.push(frame(title, note, board + pair(panel("队列 · 左侧先出", tickets(queue)),
        panel(path.length ? "一条路线" : "已发现节点",
          chips(path.length ? path.map((node) => chip(node, "is-active")) : [...seen].map((node) => chip(node, "is-visited")))))));
    }
    show("从节点 0 开始", "这张图有两个连通分量。从起点出发，只能点亮与它相连的部分。");
    while (queue.length) {
      const node = queue.shift();
      let arrived = false;
      for (const [a, b] of edges) {
        const neighbor = a === node ? b : b === node ? a : null;
        if (neighbor === null || seen.has(neighbor)) continue;
        seen.add(neighbor);
        parent.set(neighbor, node);
        if (neighbor === destination) {
          const path = [destination];
          let current = node;
          while (current !== undefined) {
            path.unshift(current);
            current = parent.get(current);
          }
          show("发现目标 · 返回 True", "顺着橙线可以从源点走到目标。即使图中有环，已登记的节点也不再入队。", node, path);
          arrived = true;
          break;
        }
        queue.push(neighbor);
      }
      if (arrived) return frames;
      show(`扩展节点 ${node}`, "沿无向边查看邻居，通过已发现集合跳过重复候选。", node);
    }
    show("队列耗尽 · 返回 False", "源点所在分量已经搜完，目标在另一块分量里。");
    return frames;
  }
  demos.set("reach", ["3", "5"].map((target) => ({ label: `目标 ${target}`, frames: reachTrace(target) })));

  function courseTrace(withCycle) {
    const layout = { A: [13,27], B: [13,73], C: [48,51], D: [83,48], E: [45,18] };
    const edges = [["A","C"],["B","C"],["C","D"],["A","E"],["E","D"]];
    if (withCycle) edges.push(["D","A"]);
    const lessons = Object.keys(layout);
    const count = new Map(lessons.map((course) => [course, edges.filter(([, b]) => b === course).length]));
    const queue = lessons.filter((course) => count.get(course) === 0);
    const finished = [];
    const cut = new Set();
    const frames = [];
    function render(title, note, current, last, end = false, jump) {
      const locked = end && finished.length < lessons.length;
      const board = graph(layout, edges, (node) => ({
        note: node === current && !end ? "上课" : finished.includes(node) ? "完成" : count.get(node) ? `余 ${count.get(node)} 门` : "就绪",
        tone: node === current ? "is-active" : finished.includes(node) ? "is-visited" : locked ? "is-error" : queue.includes(node) ? "is-frontier" : ""
      }), (a, b) => last === a + b ? "active" : cut.has(a + b) ? "cut" : locked ? "error" : "base", true);
      frames.push(frame(title, note, board
        + pair(panel("现在能上的课 · 队首先上", tickets(queue)),
          panel("已经完成的顺序", chips(finished.map((course) => chip(course, "is-visited"))))), jump));
    }
    render("只有零入度课程先入队", "每条箭头是一项先修要求。节点旁的数字是仍没有完成的先修门数。");
    while (queue.length) {
      const current = queue.shift();
      finished.push(current);
      render(`出队 · 上完 ${current}`, "开始划掉这门课指向后修课程的出边。", current);
      for (const [a, b] of edges) {
        if (a !== current) continue;
        const old = count.get(b);
        const remaining = old - 1;
        count.set(b, remaining);
        cut.add(a + b);
        if (remaining === 0) queue.push(b);
        render(`解除 ${a} → ${b} · ${b} 的入度 ${old} → ${remaining}`,
          remaining === 0 ? `${b} 的所有先修已经完成，立刻进入就绪队列。` : `${b} 还有 ${remaining} 门先修，此刻仍不能入队。`,
          current, a + b, false, remaining === 0 && b === "C" ? "最后一把锁解除" : undefined);
      }
    }
    const success = finished.length === lessons.length;
    render(success ? "全部完成 · 得到拓扑序" : "队列耗尽 · 依赖环仍锁住课程",
      success ? `207 返回 True，210 可返回顺序 ${finished.join(" → ")}。` : "剩余依赖中有环。207 返回 False，210 返回空列表。",
      null, null, true, "看最终状态");
    return frames;
  }
  demos.set("courses", [
    { label: "可以学完 · 有向无环图", frames: courseTrace(false) },
    { label: "学不完 · 存在依赖环", frames: courseTrace(true) }
  ]);

  function oceanTrace(mode) {
    const terrain = [1,2,2,3,5, 3,2,3,4,4, 2,4,5,3,1, 6,7,1,4,5, 5,1,1,2,4];
    const rows = 5, cols = 5;
    const left = coast(rows, cols, (r,c) => r === 0 || c === 0);
    const right = coast(rows, cols, (r,c) => r === rows - 1 || c === cols - 1);
    const rising = (to, from) => terrain[to] >= terrain[from];
    const stepsP = wave(rows, cols, left, rising);
    const stepsA = wave(rows, cols, right, rising);
    const onlyP = mode === "pacific";
    const onlyA = mode === "atlantic";
    const both = !onlyP && !onlyA;
    const rounds = both ? Math.max(stepsP.length, stepsA.length) : onlyP ? stepsP.length : stepsA.length;
    const frames = [];
    for (let step = 0; step < rounds; step += 1) {
      const p = stepsP[Math.min(step, stepsP.length - 1)];
      const a = stepsA[Math.min(step, stepsA.length - 1)];
      const final = step === rounds - 1;
      const shared = [...p.distance.keys()].filter((i) => a.distance.has(i));
      const map = grid(rows, cols, (i) => {
        const blue = !onlyA && p.distance.has(i);
        const green = !onlyP && a.distance.has(i);
        const active = (!onlyA && stepsP[step]?.current.includes(i)) || (!onlyP && stepsA[step]?.current.includes(i));
        return {
          value: terrain[i], note: blue && green ? "双海" : "",
          tone: `${blue && green ? "is-both" : blue ? "is-pacific" : green ? "is-atlantic" : "is-faded"} ${active ? "is-wave" : ""}`
        };
      });
      const legend = stats(!onlyA ? chip(`太平洋 ${p.distance.size} 格`, "is-frontier") : "",
        !onlyP ? chip(`大西洋 ${a.distance.size} 格`, "is-visited") : "", both ? chip(`交集 ${shared.length} 格`, "is-active") : "");
      frames.push(frame(final ? (both ? `波前停止 · ${shared.length} 格能流向双海` : "该海岸的逆向搜索已结束") : `第 ${step} 层 · 从海岸逆流爬坡`,
        step === 0 ? "上边和左边接太平洋，下边和右边接大西洋。两片海分别拥有自己的多源队列。"
          : final ? (both ? "双色格同时属于两份可达集合，因此正向各有一条路把水送至两片海。" : "本图所有着色格都能沿正向水流到所选海岸。")
            : "当相邻格更低时，逆向波前无法踏进去。等高和更高的格子才允许入队。",
        '<div class="bfs-tags"><span class="bfs-coast-p">太平洋 · 上／左</span><span class="bfs-coast-a">大西洋 · 下／右</span></div>' + map + legend,
        final ? "看最终可达范围" : undefined));
    }
    return frames;
  }
  demos.set("oceans", [
    { label: "叠加两片海", frames: oceanTrace("both") },
    { label: "单看太平洋", frames: oceanTrace("pacific") },
    { label: "单看大西洋", frames: oceanTrace("atlantic") }
  ]);

  const mapObserver = new ResizeObserver((entries) => entries.forEach(({ target }) => draw(target)));
  let stopActivePlayback;

  function mount(figure, cases) {
    const hasJumps = cases.some(({ frames }) => frames.some(({ jump }) => jump));
    figure.insertAdjacentHTML("beforeend", `
      ${cases.length > 1 ? `<div class="bfs-cases" role="group" aria-label="演示情形">${cases.map(({ label }, i) =>
        `<button type="button" data-bfs-case="${i}">${label}</button>`).join("")}</div>` : ""}
      ${hasJumps ? '<div class="bfs-jumps" role="group" aria-label="跳到关键步骤"></div>' : ""}
      <div class="bfs-caption" aria-live="polite" aria-atomic="true"></div>
      <div class="bfs-stage"></div>
      <div class="bfs-controls">
        <button type="button" data-previous>上一步</button>
        <button type="button" data-play>播放</button>
        <button type="button" data-next class="bfs-next">下一步</button>
        <input type="range" min="1" step="1" aria-label="演示进度">
        <output aria-hidden="true"></output>
      </div>`);
    const body = figure.querySelector(".bfs-stage");
    const copy = figure.querySelector(".bfs-caption");
    const switches = [...figure.querySelectorAll("[data-bfs-case]")];
    const jumpBar = figure.querySelector(".bfs-jumps");
    const previous = figure.querySelector("[data-previous]");
    const next = figure.querySelector("[data-next]");
    const play = figure.querySelector("[data-play]");
    const progress = figure.querySelector("input");
    const fraction = figure.querySelector("output");
    let selected = 0;
    let step = 0;
    let clock;
    let maps = [];

    function render() {
      const { frames } = cases[selected];
      const { title, note, view } = frames[step];
      for (const [i, button] of switches.entries()) button.setAttribute("aria-pressed", String(i === selected));
      for (const button of jumpBar?.querySelectorAll("button") ?? []) {
        highlight(button, Number(button.dataset.jump) === step, "step");
      }
      maps.forEach((map) => mapObserver.unobserve(map));
      body.innerHTML = view;
      maps = [...body.querySelectorAll("[data-bfs-map]")];
      maps.forEach((map) => {
        draw(map);
        mapObserver.observe(map);
      });
      copy.innerHTML = `<p><strong>${title}</strong>${note}</p>`;
      previous.disabled = step === 0;
      next.disabled = step === frames.length - 1;
      play.textContent = clock ? "暂停" : next.disabled ? "重播" : "播放";
      progress.max = String(frames.length);
      progress.value = String(step + 1);
      progress.setAttribute("aria-valuetext", `第 ${step + 1} 步，共 ${frames.length} 步，${title}`);
      fraction.textContent = `${step + 1} / ${frames.length}`;
    }

    function stop() {
      if (!clock) return;
      clearInterval(clock);
      clock = undefined;
      play.textContent = next.disabled ? "重播" : "播放";
      if (stopActivePlayback === stop) stopActivePlayback = undefined;
    }

    function move(index) {
      stop();
      step = index;
      render();
    }

    function updateJumps() {
      if (!jumpBar) return;
      jumpBar.innerHTML = cases[selected].frames.map(({ jump }, i) =>
        jump ? `<button type="button" data-jump="${i}">${jump}</button>` : "").join("");
      jumpBar.hidden = !jumpBar.firstElementChild;
    }

    for (const button of switches) button.addEventListener("click", () => {
      selected = Number(button.dataset.bfsCase);
      updateJumps();
      move(0);
    });
    jumpBar?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-jump]");
      if (button) move(Number(button.dataset.jump));
    });
    previous.addEventListener("click", () => move(step - 1));
    next.addEventListener("click", () => move(step + 1));
    progress.addEventListener("input", () => move(Number(progress.value) - 1));
    play.addEventListener("click", () => {
      if (clock) {
        stop();
        return;
      }
      stopActivePlayback?.();
      if (next.disabled) step = 0;
      clock = setInterval(() => {
        step += 1;
        render();
        if (next.disabled) stop();
      }, 1650);
      stopActivePlayback = stop;
      render();
    });
    updateJumps();
    render();
  }

  window.addEventListener("hashchange", () => stopActivePlayback?.());

  for (const figure of document.querySelectorAll("[data-bfs-demo]")) {
    mount(figure, demos.get(figure.dataset.bfsDemo));
  }
})();
