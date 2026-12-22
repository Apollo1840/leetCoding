"use strict";

const phone = { 2: "abc", 3: "def", 4: "ghi", 5: "jkl", 6: "mno", 7: "pqrs", 8: "tuv", 9: "wxyz" };
const wordBoard = ["ABCE", "SFCS", "ADEE"];
const graph = [[1, 2], [3], [3], []];
const ladderWords = ["hot", "hut", "dot", "lot", "hum", "dog", "log", "cog"];
const lessonDemos = {
  concept: "17", method: "46", "17": "17", "78": "78", "46": "46",
  "90": "90", "131": "131", "79": "79", "797": "797", "126": "126",
};

const demoOptions = {
  "17": { label: "按键", values: ["23", "27", "7"] },
  "78": { label: "写法", values: ["选或不选", "枚举下一项"] },
  "90": { label: "去重", values: ["排序并跳过", "逐个跳过（观察重复）", "循环同层去重"] },
  "79": { label: "目标单词", values: ["ABCCED", "SEE", "ABCB"] },
  "126": { label: "DFS 方向", values: ["反向追溯前驱", "正向遍历分层图"] },
};

const stages = {
  scan: "检查候选", use: "使用资源 ↓", complete: "完成 ✓",
  free: "释放资源 ↑", skip: "跳过 ×", bfs: "BFS 分层", done: "搜索结束",
};
const resourceLabels = {
  "17": "剩余按键", "46": "下标状态", "78": "待考虑元素", "90": "待考虑元素",
  "131": "剩余字符串", "79": "待匹配字符", "797": "出边候选", "126": "下一步候选",
};

function buildTrace(problem, option) {
  const frames = [];
  const nodes = [{ id: 0, parent: null, label: "起点", depth: 0 }];
  const path = [];
  const stack = [0];
  const answers = [];
  const occupied = [];
  const discovered = {};
  const edges = [];
  let word = "";

  function frame(stage, detail, resource, extra = {}) {
    frames.push({
      stage, detail, resource, path: path.slice(), stack: stack.slice(),
      answers: answers.slice(), occupied: occupied.slice(), word,
      discovered: { ...discovered }, edges: edges.slice(), ...extra,
    });
  }

  function use(label, detail, resource, value = label, extra = {}) {
    const parent = stack.at(-1);
    const id = nodes.length;
    nodes.push({ id, parent, label, depth: stack.length });
    stack.push(id);
    if (value !== null) path.push(value);
    frame("use", detail, resource, extra);
  }

  function free(detail, resource, value = true, extra = {}) {
    const from = stack.pop();
    if (value) path.pop();
    frame("free", detail, resource, { from, ...extra });
  }

  function collect(detail, resource, answer = path.join(" → ")) {
    answers.push(answer || "∅");
    frame("complete", detail, resource);
  }

  if (problem === "17") {
    const digits = demoOptions["17"].values[option];
    const remaining = i => digits.slice(i).split("").join(" ") || "无";
    function dfs(i) {
      if (i === digits.length) {
        collect("按键已全部处理，收集当前字母串。", "无", path.join(""));
        return;
      }
      for (const letter of phone[digits[i]]) {
        use(letter, `在按键 ${digits[i]} 上选 ${letter}。`, remaining(i + 1));
        dfs(i + 1);
        free(`移除 ${letter}，继续试按键 ${digits[i]} 上的其他字母。`, remaining(i));
      }
    }
    frame("scan", "从第一个按键开始。", remaining(0));
    dfs(0);
  }

  if (problem === "46") {
    const nums = [1, 2, 3];
    const resource = () => nums.map((n, i) => occupied.includes(i) ? `${n} 已用` : `${n} 可选`).join(" · ");
    function dfs() {
      if (path.length === nums.length) {
        collect("每个下标恰好用过一次，保存路径副本。", resource());
        return;
      }
      nums.forEach((n, i) => {
        if (occupied.includes(i)) {
          frame("skip", `${n} 已在当前路径上，跳过。`, resource());
          return;
        }
        occupied.push(i);
        use(String(n), `加入 ${n}，锁住下标 ${i}。`, resource());
        dfs();
        occupied.pop();
        free(`移除 ${n}，释放下标 ${i}。`, resource());
      });
    }
    frame("scan", "第一层可以选择任意下标。", resource());
    dfs();
  }

  if (problem === "78" || problem === "90") {
    const nums = problem === "78" ? [1, 2, 3] : [1, 2, 2];
    const dedup = problem === "90" && option !== 1;
    const loop = (problem === "78" && option === 1) || (problem === "90" && option === 2);
    const remaining = i => nums.slice(i).map((n, j) => `${n}[${i + j}]`).join(" · ") || "无";
    const save = i => collect(loop ? "每个节点都是一个子集。" : "所有下标均已决定，收集子集。",
      remaining(i), `[${path.join(", ")}]`);
    function binary(i) {
      if (i === nums.length) {
        save(i);
        return;
      }
      const n = nums[i];
      use(`选 ${n}`, `选下标 ${i} 的 ${n}，处理下一项。`, remaining(i + 1), n);
      binary(i + 1);
      free(`撤销对下标 ${i} 的选择。`, remaining(i));
      let next = i + 1;
      while (dedup && next < nums.length && nums[next] === n) next++;
      if (next > i + 1) {
        frame("skip", `不选 ${n} 后跳过余下的连续 ${n}，避免重复选出同一个子集。`, remaining(next));
      }
      use(`不选 ${n}`, `跳到下标 ${next}，路径保持原样。`, remaining(next), null);
      binary(next);
      free(`返回下标 ${i}，路径无需修改。`, remaining(i), false);
    }
    function enumerate(start) {
      save(start);
      for (let i = start; i < nums.length; i++) {
        if (dedup && i > start && nums[i] === nums[i - 1]) {
          frame("skip", `同一层已尝试过 ${nums[i]}，跳过下标 ${i}。`, remaining(i + 1));
          continue;
        }
        use(String(nums[i]), `选下标 ${i}；下一层从 ${i + 1} 开始。`, remaining(i + 1), nums[i]);
        enumerate(i + 1);
        free(`移除 ${nums[i]}，继续枚举同层候选。`, remaining(i + 1));
      }
    }
    frame("scan", problem === "90" ? "先排序，让相等元素排在一起。" : "从下标 0 开始。", remaining(0));
    if (loop) enumerate(0);
    else binary(0);
  }

  if (problem === "131") {
    const s = "aab";
    const remaining = start => s.slice(start) || "无";
    function dfs(start) {
      if (start === s.length) {
        collect("整串已切完，保存分割方案。", "无", path.join(" | "));
        return;
      }
      for (let end = start; end < s.length; end++) {
        const part = s.slice(start, end + 1);
        if (part !== [...part].reverse().join("")) {
          frame("skip", `「${part}」不是回文，剪掉这个切法。`, remaining(start), { start, end });
          continue;
        }
        use(part, `切下「${part}」，下一层从 ${end + 1} 开始。`, remaining(end + 1), part, { start: end + 1 });
        dfs(end + 1);
        free(`撤销切分「${part}」，继续延长右端点。`, remaining(start), true, { start });
      }
    }
    frame("scan", "固定左端点 0，依次尝试右端点。", s, { start: 0 });
    dfs(0);
  }

  if (problem === "79") {
    word = demoOptions["79"].values[option];
    const remaining = i => word.slice(i) || "无";
    function dfs(r, c, i) {
      const pos = r * 4 + c;
      if (r < 0 || r >= wordBoard.length || c < 0 || c >= wordBoard[0].length) return false;
      if (occupied.includes(pos) || wordBoard[r][c] !== word[i]) {
        const detail = occupied.includes(pos) ? "格子已被当前路径占用。" : `需要 ${word[i]}，该格是 ${wordBoard[r][c]}。`;
        frame("skip", detail, remaining(i), { cell: pos });
        return false;
      }
      occupied.push(pos);
      use(word[i], `匹配 ${word[i]}，将格子标记为 #。`, remaining(i + 1), word[i], { cell: pos });
      let found = i + 1 === word.length;
      if (found) collect("单词全部匹配，开始逐层恢复棋盘。", "无", "True");
      else {
        found = [[0, 1], [1, 0], [0, -1], [-1, 0]]
          .some(([dr, dc]) => dfs(r + dr, c + dc, i + 1));
      }
      occupied.pop();
      free(`恢复格子中的 ${word[i]}${found ? "，继续向上传递 True" : ""}。`, remaining(i), true, { cell: pos });
      return found;
    }
    frame("scan", `从可能的起点寻找 ${word}。`, word);
    const found = wordBoard.some((row, r) => [...row].some((letter, c) => letter === word[0] && dfs(r, c, 0)));
    if (!found) answers.push("False");
  }

  if (problem === "797") {
    path.push(0);
    nodes[0].label = "0";
    const options = node => graph[node].join("、") || "无";
    function dfs(node) {
      if (node === graph.length - 1) {
        collect("到达终点 3，保存当前路径。", "无");
        return;
      }
      for (const next of graph[node]) {
        use(String(next), `沿有向边 ${node} → ${next} 前进。`, options(next), next);
        dfs(next);
        free(`返回 ${node}，继续尝试它的出边。`, options(node));
      }
    }
    frame("scan", "从源点 0 出发。", options(0));
    dfs(0);
  }

  if (problem === "126") {
    const begin = "hit";
    const end = "cog";
    const parents = {};
    const queue = [begin];
    discovered[begin] = 0;
    frame("bfs", "将 hit 放入队列，距离为 0。", begin);
    for (let head = 0; head < queue.length && !(end in discovered);) {
      const boundary = queue.length;
      while (head < boundary) {
        const from = queue[head++];
        for (const to of ladderWords) {
          if (to === from || [...from].filter((ch, i) => ch !== to[i]).length !== 1) continue;
          if (!(to in discovered)) {
            discovered[to] = discovered[from] + 1;
            queue.push(to);
          }
          if (discovered[to] !== discovered[from] + 1) continue;
          (parents[to] ??= []).push(from);
          edges.push([from, to]);
          frame("bfs", `记录 ${from} → ${to}（距离 ${discovered[from]} → ${discovered[to]}）。`, queue.slice(head).join("、") || "队列为空");
        }
      }
    }

    const reverse = option === 0;
    const adjacency = reverse ? parents : Object.fromEntries(queue.map(from => [
      from, edges.filter(([source]) => source === from).map(([, to]) => to),
    ]));
    const beginDfs = reverse ? end : begin;
    const goal = reverse ? begin : end;
    const choices = current => adjacency[current]?.join("、") || "无";
    path.push(beginDfs);
    nodes[0].label = beginDfs;
    function dfs(current) {
      if (current === goal) {
        const answer = reverse ? path.slice().reverse() : path;
        collect("找到一条最短序列，按 hit → cog 的顺序保存。", "无", answer.join(" → "));
        return;
      }
      if (!adjacency[current]?.length) frame("skip", `${current} 无法再往前走，返回上一层。`, "无");
      for (const next of adjacency[current] || []) {
        use(next, `${reverse ? "向上一层追溯" : "向下一层推进"}到 ${next}。`, choices(next));
        dfs(next);
        free(`移除 ${next}，回到 ${current}。`, choices(current));
      }
    }
    frame("scan", `BFS 完成。从 ${beginDfs} 开始枚举。`, choices(beginDfs));
    dfs(beginDfs);
  }

  frame("done", problem === "79" ? `判定结果为 ${answers[0]}，棋盘已恢复。` : "所有分支已处理，结果已保存。", "—");
  return { frames, nodes };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function treeLayout(nodes) {
  const children = nodes.map(() => []);
  nodes.slice(1).forEach(node => children[node.parent].push(node));
  let leaf = 0;
  function place(node) {
    const kids = children[node.id];
    kids.forEach(place);
    node.x = kids.length ? (kids[0].x + kids.at(-1).x) / 2 : leaf++;
  }
  place(nodes[0]);
  return { leaves: leaf, depth: Math.max(...nodes.map(node => node.depth)) };
}

function treeGraphic(nodes, layout, frame, seen, width) {
  const nodeWidth = node => Math.max(22, node.label.length * 12 + 6);
  const widest = Math.max(...nodes.slice(1).map(nodeWidth), 22);
  const inset = widest / 2 + 7;
  const graphWidth = Math.max(width, 2 * inset + (layout.leaves - 1) * (widest + 4));
  const spread = layout.leaves > 1 ? (graphWidth - 2 * inset) / (layout.leaves - 1) : 0;
  const x = node => layout.leaves === 1 ? graphWidth / 2 : inset + node.x * spread;
  const y = node => 28 + node.depth * 55;
  const active = frame.stack.at(-1);
  const depth = layout.depth;
  const lines = nodes.slice(1).map(node => {
    const parent = nodes[node.parent];
    const state = node.id === frame.from ? "returning" : frame.stack.includes(node.id) ? "on-path" : seen.has(node.id) ? "seen" : "";
    return `<line class="${state}" x1="${x(parent)}" y1="${y(parent)}" x2="${x(node)}" y2="${y(node)}"></line>`;
  }).join("");
  const marks = nodes.map(node => {
    const state = node.id === active ? `active ${frame.stage}` : frame.stack.includes(node.id) ? "on-path" : seen.has(node.id) ? "seen" : "";
    const nodeSize = nodeWidth(node);
    return `<g class="bt-node ${state}" transform="translate(${x(node)} ${y(node)})">
      <rect x="${-nodeSize / 2}" y="-14" width="${nodeSize}" height="28" rx="7"></rect><text y="1">${escapeHtml(node.label)}</text></g>`;
  }).join("");
  const origin = frame.from ?? (frame.stage === "use" ? nodes[active].parent : null);
  const mover = nodes[frame.from ?? active];
  return {
    markup: `<svg role="img" aria-label="决策树，当前层 ${frame.stack.length - 1}，${escapeHtml(frame.detail)}" width="${graphWidth}" height="${depth * 55 + 58}">${lines}${marks}
      ${origin === null ? "" : `<circle class="bt-cursor ${frame.stage === "free" ? "returning" : ""}" r="5" hidden></circle>`}</svg>`,
    center: x(mover),
    motion: origin === null ? null : [nodes[origin], nodes[active]].map(node => ({
      transform: `translate(${x(node)}px, ${y(node)}px)`,
    })),
  };
}

function gridGraphic(frame) {
  const cells = wordBoard.flatMap((row, r) => [...row].map((letter, c) => {
    const pos = r * 4 + c;
    const used = frame.occupied.indexOf(pos);
    const focused = frame.cell === pos;
    return `<span class="bt-cell ${used >= 0 ? "used" : ""} ${focused ? frame.stage : ""}"
      aria-label="${r + 1} 行 ${c + 1} 列 ${letter}${used >= 0 ? " 已占用" : ""}">${used >= 0 ? "#" : letter}${used >= 0 ? `<small>${used + 1}</small>` : ""}</span>`;
  })).join("");
  return `<div class="bt-grid" role="group" aria-label="棋盘，# 表示占用，小数字表示路径顺序">${cells}</div>`;
}

function graphGraphic(problem, frame) {
  const dag = problem === "797";
  const positions = dag
    ? { 0: [0, 1], 1: [1, 0], 2: [1, 2], 3: [2, 1] }
    : { hit: [0, 1], hot: [1, 1], hut: [1, 3], dot: [2, 0], lot: [2, 2], hum: [2, 3], dog: [3, 0], log: [3, 2], cog: [4, 1] };
  const edges = dag ? [[0, 1], [0, 2], [1, 3], [2, 3]] : frame.edges;
  const width = 360;
  const x = id => 30 + positions[id][0] * (300 / (dag ? 2 : 4));
  const y = id => 26 + positions[id][1] * 49;
  const lines = edges.map(([from, to]) => {
    const dx = x(to) - x(from);
    const dy = y(to) - y(from);
    const length = Math.hypot(dx, dy);
    const i = frame.path.indexOf(from);
    const j = frame.path.indexOf(to);
    const state = i >= 0 && j >= 0 && Math.abs(i - j) === 1 ? "on-path" : "seen";
    const start = [x(from) + dx * 22 / length, y(from) + dy * 22 / length];
    const end = [x(to) - dx * 23 / length, y(to) - dy * 23 / length];
    const arrow = [end[0] - dx * 8 / length, end[1] - dy * 8 / length];
    return `<line class="${state}" x1="${start[0]}" y1="${start[1]}" x2="${end[0]}" y2="${end[1]}"></line>
      <polygon class="${state}" points="${end.join(",")} ${arrow[0] - dy * 4 / length},${arrow[1] + dx * 4 / length} ${arrow[0] + dy * 4 / length},${arrow[1] - dx * 4 / length}"></polygon>`;
  }).join("");
  const marks = Object.keys(positions).map(id => {
    const index = frame.path.findIndex(value => String(value) === id);
    const state = index >= 0 && index === frame.path.length - 1 ? `active ${frame.stage}` : index >= 0 ? "on-path" : dag || id in frame.discovered ? "seen" : "";
    return `<g class="bt-node ${state}" transform="translate(${x(id)} ${y(id)})">
      <rect x="-21" y="-14" width="42" height="28" rx="8"></rect><text y="1">${id}</text>${dag || !(id in frame.discovered) ? "" : `<text y="23" class="bt-distance">d=${frame.discovered[id]}</text>`}</g>`;
  }).join("");
  return `<svg class="bt-input-graph" role="img" aria-label="${dag ? "输入有向无环图" : "BFS 最短距离分层图"}" viewBox="0 0 ${width} ${dag ? 156 : 204}">${lines}${marks}</svg>`;
}

function mountPlayer(player) {
  const problem = lessonDemos[player.dataset.demo];
  const option = player.querySelector("select");
  const options = demoOptions[problem];
  const method = player.dataset.demo === "method";
  const tree = player.querySelector(".bt-tree");
  const input = player.querySelector(".bt-input");
  const slider = player.querySelector("input[type=range]");
  const prev = player.querySelector("[data-prev]");
  const next = player.querySelector("[data-next]");
  const play = player.querySelector("[data-play]");
  const readout = player.querySelector(".bt-readout");
  const stage = player.querySelector(".bt-stage");
  const status = player.querySelector(".bt-status");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0;
  let timer;
  let trace;
  let layout;

  if (method) {
    option.replaceChildren(new Option("显式恢复 path", "0"), new Option("复制 path，仍释放 used", "1"));
  } else if (options && player.dataset.demo !== "concept") {
    option.closest("label").firstChild.textContent = options.label + " ";
    option.replaceChildren(...options.values.map((value, i) => new Option(value, i)));
  } else {
    option.closest("label").hidden = true;
  }

  function render(animate = true) {
    const { frames, nodes } = trace;
    const current = frames[index];
    const isCopy = method && option.value === "1";
    const seen = new Set(frames.slice(0, index + 1).map(frame => frame.stack.at(-1)));
    const picture = treeGraphic(nodes, layout, current, seen, tree.clientWidth || 320);
    tree.innerHTML = picture.markup;
    tree.hidden = current.stage === "bfs";
    const motionEnabled = animate && !reducedMotion.matches;
    tree.scrollTo({ left: picture.center - tree.clientWidth / 2, behavior: motionEnabled ? "smooth" : "instant" });
    if (picture.motion && motionEnabled) {
      const cursor = tree.querySelector(".bt-cursor");
      cursor.removeAttribute("hidden");
      const animation = cursor.animate(picture.motion, { duration: 310, easing: "ease-in-out" });
      animation.onfinish = () => cursor.setAttribute("hidden", "");
    }
    if (problem === "79") input.innerHTML = gridGraphic(current);
    if (problem === "797" || problem === "126") {
      const label = problem === "797" ? "输入有向图" : "BFS 距离分层图";
      input.innerHTML = `<div class="bt-diagram-label">${label}</div>${graphGraphic(problem, current)}`;
    }
    if (problem === "131") {
      const consumed = current.start ?? (current.stage === "complete" ? 3 : 0);
      input.innerHTML = `<div class="bt-string" aria-label="待切分字符串 aab">${[..."aab"].map((char, i) =>
        `<span class="bt-cell ${current.stage === "skip" && i >= current.start && i <= current.end ? "skip" : i < consumed ? "used" : ""}">${char}<small>${i}</small></span>`).join("")}</div>`;
    }
    const previousStage = stage.dataset.stage;
    stage.dataset.stage = current.stage;
    stage.textContent = stages[current.stage];
    status.textContent = isCopy && current.stage === "free"
      ? "子调用返回，父层继续使用自己的 path；共享的 used 仍须释放。"
      : current.detail;
    if (motionEnabled && previousStage !== current.stage) {
      stage.animate([{ transform: "translateY(4px)", opacity: .55 }, { transform: "translateY(0)", opacity: 1 }], { duration: 220 });
    }
    player.querySelector("[data-path]").textContent = current.path.join(problem === "17" || problem === "79" ? "" : " → ") || "∅";
    player.querySelector("[data-resource]").textContent = current.resource;
    player.querySelector("[data-resource-label]").textContent = current.stage === "bfs" ? "BFS 队列" : resourceLabels[problem];
    player.querySelector("[data-results]").textContent = current.answers.join(" · ") || "—";
    player.querySelector("[data-result-label]").textContent = problem === "79" ? "判定" : `已收集 · ${current.answers.length}`;
    readout.value = `${index + 1} / ${frames.length}`;
    slider.value = index;
    slider.setAttribute("aria-valuetext", `第 ${index + 1} 步，共 ${frames.length} 步，${stages[current.stage]}`);
    prev.disabled = index === 0;
    next.disabled = index === frames.length - 1;
    player.querySelectorAll("[data-copy]").forEach(line => { line.hidden = !isCopy; });
    player.querySelectorAll("[data-mutable]").forEach(line => { line.hidden = isCopy; });
    player.querySelectorAll(".bt-code [data-line]").forEach(line => {
      line.classList.toggle("current", line.dataset.line.split(" ").includes(current.stage));
    });
  }

  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    play.textContent = "播放";
    play.setAttribute("aria-pressed", "false");
    status.setAttribute("aria-live", "polite");
  }

  function load() {
    stop();
    index = 0;
    trace = buildTrace(problem, method ? 0 : Number(option.value));
    layout = treeLayout(trace.nodes);
    slider.max = trace.frames.length - 1;
    render(false);
  }

  function seek(value) {
    stop();
    index = value;
    render();
  }

  option.addEventListener("change", () => {
    if (method) seek(index);
    else load();
  });
  prev.addEventListener("click", () => seek(index - 1));
  next.addEventListener("click", () => seek(index + 1));
  slider.addEventListener("input", () => seek(Number(slider.value)));
  play.addEventListener("click", () => {
    if (timer !== undefined) {
      stop();
      return;
    }
    if (index === trace.frames.length - 1) {
      index = 0;
      render();
    }
    play.textContent = "暂停";
    play.setAttribute("aria-pressed", "true");
    status.setAttribute("aria-live", "off");
    timer = window.setInterval(() => {
      index++;
      render();
      if (index === trace.frames.length - 1) stop();
    }, 790);
  });

  window.addEventListener("hashchange", () => {
    if (player.closest("[data-lesson]").hidden) stop();
  });
  load();
  new ResizeObserver(() => render(false)).observe(tree);
}

document.querySelectorAll("[data-demo]").forEach(mountPlayer);
