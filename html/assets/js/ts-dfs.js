(() => {
  "use strict";

  // Each step shows one decision on a fixed example. Node IDs distinguish equal values.
  const demos = {
    547: {
      label: "城市 0 和 1 相连，城市 2 单独成组",
      height: 118,
      nodes: { a: [68, 36, "0"], b: [152, 36, "1"], c: [258, 36, "2"] },
      callouts: { seen: [160, 90] },
      edges: [["a", "b"]],
      steps: [
        { note: "依次扫描城市。遇到还没登记的城市，才开一趟搜索。",
          flow: { badges: { seen: ["seen = ∅"] } },
          code: ["scan", "从外层循环找新的搜索起点"], checks: ["省份 0"] },
        { focus: "a", kept: ["a"], labels: { a: "省份 1" },
          flow: { badges: { seen: ["seen = {", { value: 0, from: "a" }, "}"] } },
          code: ["start", "city = 0，count 变成 1"],
          note: "城市 0 首次遇到，登记并入栈，省份数加一。", checks: ["省份 1", "已登记 0"] },
        { focus: "b", move: ["a", "b"], kept: ["a", "b"], labels: { a: "省份 1", b: "省份 1" },
          flow: { badges: { seen: ["seen = {0, ", { value: 1, from: "b" }, "}"] } },
          code: ["neighbor", "current = 0，发现 other = 1"],
          note: "从 0 发现 1。同一趟搜索找到的城市归到同一省份。", checks: ["省份 1", "已登记 0、1"] },
        { focus: "a", move: ["b", "a"], kept: ["a", "b"], labels: { a: "已登记", b: "省份 1" },
          flow: { badges: { seen: ["seen = {0, 1}"] } },
          code: ["neighbor", "other = 0 已在 seen 中，跳过入栈"],
          note: "处理 1 时再次看到 0，登记表里已经有它，直接跳过。", checks: ["省份 1", "城市 0 已登记 ✓"], verdict: "pass" },
        { focus: "c", kept: ["a", "b", "c"], labels: { a: "省份 1", b: "省份 1", c: "省份 2" },
          flow: { badges: { seen: ["seen = {0, 1, ", { value: 2, from: "c" }, "}"] } },
          code: ["start", "city = 2，count 变成 2"],
          note: "扫到 2 时还没登记，单独开一趟搜索。城市已经扫完。", checks: ["已登记 0、1、2", "共 2 个省份 ✓"], verdict: "pass" }
      ]
    },
    112: {
      label: "根为 5，左下路径 5、3、1，右下路径 5、2、1",
      width: 352,
      height: 200,
      nodes: { root: [176, 24, "5"], left: [92, 91, "3"], right: [260, 91, "2"],
        leftLeaf: [53, 155, "1"], leftEmpty: [139, 155, "空"], rightLeaf: [228, 155, "1"] },
      edges: [["root", "left"], ["root", "right"], ["left", "leftLeaf"], ["left", "leftEmpty"], ["right", "rightLeaf"]],
      steps: [
        { focus: "root", flow: { badges: { root: ["pathSum(5, 8)"] } },
          note: "从节点 5 到某个叶子，能凑出 8 吗？",
          code: ["contract", "hasPathSum(节点 5, 8) · 从 5 到某个叶子能否凑出 8？"], checks: ["剩余 8", "等待到达叶子"] },
        { focus: "root", hold: true,
          flow: { calculate: "root", badges: {
            root: ["8", " − 5", " = ", { value: 3 }],
            left: ["pathSum(3, ", { value: 3, from: "root" }, ")"],
            right: ["pathSum(2, ", { value: 3, from: "root" }, ")"]
          } },
          code: ["recurse", "hasPathSum(节点 3, 3) or hasPathSum(节点 2, 3)"],
          note: "扣掉当前节点后，左右子树各自收到同一个目标。先试左边。", checks: ["左右子树的目标相同"] },
        { focus: "left", move: ["root", "left"], path: ["root", "left"],
          flow: { calculate: "left", badges: {
            left: ["3", " − 3", " = ", { value: 0 }],
            leftLeaf: ["pathSum(1, ", { value: 0, from: "left" }, ")"]
          } },
          code: ["recurse", "hasPathSum(节点 3, 3) 继续调用 hasPathSum(叶子 1, 0)"],
          note: "走到 3 恰好凑够 8，但下面还有孩子，路径仍要继续。", checks: ["剩余为 0 ✓", "到达叶子 ✕"], verdict: "fail" },
        { focus: "leftLeaf", move: ["left", "leftLeaf"], path: ["root", "left", "leftLeaf"],
          flow: { badges: { leftLeaf: [{ value: "1 ≠ 0", tone: "fail" }] } },
          note: "叶子的值是 1，收到的目标是 0，返回 False。",
          code: ["leaf", "hasPathSum(叶子 1, 0) → 0 == 1 → False"],
          checks: ["到达叶子 ✓", "剩余为 0 ✕"], verdict: "fail" },
        { focus: "leftEmpty", move: ["left", "leftEmpty"],
          flow: { badges: { leftEmpty: [{ value: "空 → False", tone: "fail" }] } },
          code: ["empty", "hasPathSum(None, 0) → False"],
          note: "节点 3 的左孩子失败，代码接着检查空的右孩子。两边都返回假。", checks: ["左分支失败 ✕"], verdict: "fail" },
        { focus: "root", move: ["left", "root"],
          flow: { badges: { left: [{ value: "False", tone: "fail" }], right: ["pathSum(2, 3)"] } },
          code: ["recurse", "False or hasPathSum(节点 2, 3)"],
          note: "左分支返回失败。回到根后，用根这一层的剩余值继续试右边。", checks: ["左侧失败", "右侧从剩余 3 开始"] },
        { focus: "right", move: ["root", "right"], path: ["root", "right"],
          flow: { calculate: "right", badges: {
            right: ["3", " − 2", " = ", { value: 1 }],
            rightLeaf: ["pathSum(1, ", { value: 1, from: "right" }, ")"]
          } },
          code: ["recurse", "hasPathSum(节点 2, 3) 继续调用 hasPathSum(叶子 1, 1)"],
          note: "进入 2，还差 1，再往它的孩子走。", checks: ["3 − 2 = 1", "还要往下走"] },
        { focus: "rightLeaf", move: ["right", "rightLeaf"], path: ["root", "right", "rightLeaf"],
          kept: ["root", "right", "rightLeaf"],
          flow: { badges: { rightLeaf: [{ value: "1 = 1", tone: "pass" }] } },
          code: ["leaf", "hasPathSum(叶子 1, 1) → 1 == 1 → True"],
          note: "右侧的叶子把剩余值扣到 0。这条路径的两个条件都成立。",
          checks: ["到达叶子 ✓", "剩余为 0 ✓"], verdict: "pass", hold: true },
        { focus: "right", move: ["rightLeaf", "right"], path: ["root", "right", "rightLeaf"],
          kept: ["root", "right", "rightLeaf"],
          flow: { badges: { right: [{ value: "True", tone: "pass" }] } },
          code: ["recurse", "节点 2 的左孩子已返回 True，or 跳过右孩子"],
          note: "节点 2 的左孩子找到合格路径。这一层直接返回真。", checks: ["右分支成功 ✓"], verdict: "pass" },
        { focus: "root", move: ["right", "root"], path: ["root", "right", "rightLeaf"],
          kept: ["root", "right", "rightLeaf"],
          flow: { badges: { left: [{ value: "False", tone: "fail" }], right: [{ value: "True", tone: "pass" }] } },
          code: ["recurse", "hasPathSum(节点 5, 8) → False or True → True"],
          note: "根收到右侧成功。只要有一个分支成功，整棵树就返回真。",
          checks: ["路径 5 → 2 → 1", "总和为 8 ✓"], verdict: "pass" }
      ]
    },
    543: {
      label: "根为 1，孩子为 2 和 3，节点 2 的孩子为 4 和 5",
      height: 192,
      nodes: { root: [195, 24, "1"], left: [105, 86, "2"], right: [266, 86, "3"],
        four: [55, 148, "4"], five: [154, 148, "5"] },
      edges: [["root", "left"], ["root", "right"], ["left", "four"], ["left", "five"]],
      steps: [
        { note: "从叶子往上汇总。每个子树返回自己的直径和高度。",
          code: ["contract", "visit(node) → (子树直径, 子树高度)"], checks: ["直径数边", "高度数节点"] },
        { focus: "four", labels: { four: "高 1" },
          code: ["empty", "两个空孩子都返回 (0, 0)，叶子 4 合并为 (0, 1)"],
          note: "先处理叶子 4。一个节点的高度是 1，内部没有边。", checks: ["子树高度 1", "子树直径 0"] },
        { focus: "five", labels: { four: "高 1", five: "高 1" },
          code: ["children", "visit(节点 4) 和 visit(节点 5) 都返回 (0, 1)"],
          note: "叶子 5 同样返回高度 1、直径 0。节点 2 可以开始合并。", checks: ["左臂 1", "右臂 1"] },
        { focus: "left", move: ["five", "left"], path: ["four", "left", "five"],
          flow: { badges: {
            four: ["高 ", { value: 1 }], five: ["高 ", { value: 1 }],
            left: [{ value: 1, from: "four" }, " + ", { value: 1, from: "five" }, { value: " = 2 边", after: true }]
          } },
          code: ["combine", "visit(节点 2) → (max(0, 0, 1 + 1), 1 + max(1, 1)) = (2, 2)"],
          note: "节点 2 把两条臂接起来，子树直径是 2。往上只交出最长的一条臂的高度。",
          checks: ["4 → 2 → 5 共 2 边", "返回高度 2"], hold: true },
        { focus: "right", labels: { left: "高 2", right: "高 1" },
          code: ["children", "根收到左子树 (2, 2) 和右子树 (0, 1)"],
          note: "右边的叶子 3 返回高度 1、直径 0。根收到两棵子树的结果。", checks: ["左子树直径 2", "右子树直径 0"] },
        { focus: "root", move: ["right", "root"], path: ["four", "left", "root", "right"],
          kept: ["four", "left", "root", "right"], hold: true,
          flow: { badges: {
            left: ["高 ", { value: 2 }], right: ["高 ", { value: 1 }],
            root: [{ value: 2, from: "left" }, " + ", { value: 1, from: "right" }, { value: " = 3 边", after: true }]
          } },
          code: ["combine", "visit(根 1) → (max(2, 0, 2 + 1), 1 + max(2, 1)) = (3, 3)"],
          note: "过根路径长 2 + 1 = 3 条边，比两棵子树各自的直径都长。",
          checks: ["左内 2", "右内 0", "过根 3 ✓"], verdict: "pass" }
      ]
    },
    110: {
      label: "根 1 的左孩子为 2，节点 2 的左孩子为 3，根的右子树为空",
      nodes: { root: [179, 24, "1"], left: [103, 77, "2"], empty: [255, 77, "空"], leaf: [52, 130, "3"] },
      edges: [["root", "left"], ["root", "empty"], ["left", "leaf"]],
      steps: [
        { note: "每个节点都要过关。先从最下面的一层算高度。",
          code: ["contract", "visit(node) → (子树是否平衡, 子树高度)"], checks: ["空树高 0", "高度差最多 1"] },
        { focus: "leaf", kept: ["leaf"], labels: { leaf: "高 1" },
          code: ["empty", "两个空孩子都返回 (True, 0)"],
          note: "叶子 3 的两边都是空树，高度差为 0。它返回平衡、高度 1。",
          checks: ["两边 0 和 0", "高度差 0 ✓"], verdict: "pass" },
        { focus: "left", move: ["leaf", "left"], kept: ["left", "leaf"], labels: { left: "高 2", leaf: "高 1" },
          code: ["children", "visit(节点 2) 收到左侧 (True, 1) 和右侧 (True, 0)"],
          note: "节点 2 的左边高 1，右边高 0。高度差仍在允许范围内。",
          checks: ["两边 1 和 0", "高度差 1 ✓"], verdict: "pass" },
        { focus: "root", move: ["left", "root"], kept: ["left", "leaf"], bad: "root", hold: true,
          flow: { badges: {
            left: ["高 ", { value: 2 }], empty: ["高 ", { value: 0 }],
            root: ["|", { value: 2, from: "left" }, " − ", { value: 0, from: "empty" }, { value: "| = 2 > 1", after: true, tone: "fail" }]
          } },
          code: ["combine", "visit(根 1) → (True and True and False, 3) = (False, 3)"],
          note: "到了根，两边都平衡，但左边高 2、右边高 0。高度差超过 1，整棵树失败。",
          checks: ["两边 2 和 0", "高度差 2 ✕"], verdict: "fail" }
      ]
    },
    98: {
      label: "根为 5，左右孩子为 1 和 7，节点 7 的孩子为 4 和 8",
      nodes: { root: [145, 24, "5"], left: [65, 77, "1"], right: [225, 77, "7"],
        low: [178, 130, "4"], high: [280, 130, "8"] },
      edges: [["root", "left"], ["root", "right"], ["right", "low"], ["right", "high"]],
      steps: [
        { note: "先验证小子树。除了是否合法，每棵子树还要把最小值和最大值交给父节点。",
          code: ["contract", "visit(node) → (是否为搜索树, 最小值, 最大值)"],
          checks: ["左子树最大值 < 当前值", "当前值 < 右子树最小值"] },
        { focus: "left", kept: ["left"], labels: { left: "范围 1–1" },
          code: ["empty", "空树的 ±∞ 让叶子 1 的边界检查通过，返回 (True, 1, 1)"],
          note: "左子树只有 1，最大值和最小值都是 1。", checks: ["左子树合法 ✓", "返回范围 1–1"], verdict: "pass" },
        { focus: "low", kept: ["left", "low", "high"], labels: { low: "范围 4–4", high: "范围 8–8" },
          code: ["children", "visit(节点 7) 收到左侧 (True, 4, 4) 和右侧 (True, 8, 8)"],
          note: "7 的两个孩子分别返回自己的值，供 7 检查顺序。", checks: ["左侧最大 4", "右侧最小 8"] },
        { focus: "right", move: ["low", "right"], kept: ["left", "right", "low", "high"],
          code: ["combine", "visit(节点 7) → (True, 4, 8)"],
          labels: { right: "范围 4–8" }, note: "4 < 7 < 8，节点 7 的子树合法。整棵右子树的最小值仍然是 4。",
          checks: ["右子树合法 ✓", "返回范围 4–8"], verdict: "pass", hold: true },
        { focus: "root", move: ["right", "root"], path: ["low", "right", "root"], bad: "low",
          kept: ["left", "right", "high"], labels: { low: "越界" }, hold: true,
          flow: { badges: {
            left: ["最大 ", { value: 1 }], right: ["最小 ", { value: 4 }],
            root: [{ value: 1, from: "left" }, " < 5 < ", { value: 4, from: "right", tone: "fail" }, { value: " ✕", after: true, tone: "fail" }]
          } },
          code: ["combine", "ordered = 1 < 5 < 4 → False"],
          note: "根 5 收到 4。右侧每个值都必须大于 5，右孙节点 4 违反了这个限制。",
          checks: ["1 < 5 ✓", "5 < 4 ✕"], verdict: "fail" }
      ]
    },
    130: {
      board: ["XXXXX", "XOOXX", "XXXXX", "XOOXX", "XOXXX"],
      steps: [
        { note: "先看外圈。只有最底行有一个边界 O，可以从它开始深搜。",
          code: ["seed", "只从四条边尝试入栈"], checks: ["边界起点 1 格", "已标记 0 格"] },
        { focus: 21, kept: [21], note: "边界 O 已经能连到外面，立刻标记为 #。",
          code: ["mark", "mark(4, 1) 将边界格标为 # 并入栈"],
          checks: ["已标记 1 格", "边界可达 ✓"], verdict: "pass" },
        { focus: 16, kept: [21, 16], markFrom: 21, note: "从边界往上一格，也是 O，沿原路能连回边界。",
          code: ["walk", "从 (4, 1) 扩展到 (3, 1)"],
          checks: ["已标记 2 格", "边界可达 ✓"], verdict: "pass" },
        { focus: 17, kept: [21, 16, 17], markFrom: 16, note: "再往右一格，把这片连通区域的最后一个 O 标上。",
          code: ["walk", "从 (3, 1) 扩展到 (3, 2)"],
          checks: ["已标记 3 格", "边界可达 ✓"], verdict: "pass" },
        { kept: [21, 16, 17], flipped: [6, 7], note: "搜索结束。上面两个 O 仍没标记，被 X 隔开，两格都翻成 X。",
          code: ["finish", "value 是 O，写入 X"],
          checks: ["未能连到边界 ✕", "翻转 2 格"], verdict: "fail", hold: true },
        { kept: [21, 16, 17], flipped: [6, 7], restored: true, note: "把三个 # 恢复成 O。它们虽有两格在内部，但都有一条路通向边界。",
          code: ["finish", "value 是 #，写回 O"],
          checks: ["翻转 2 格", "保留 3 格 ✓"], verdict: "pass" }
      ]
    }
  };

  const svgNS = "http://www.w3.org/2000/svg";
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const joins = (path, from, to) => path.some((node, index) =>
    (node === from && path[index + 1] === to) || (node === to && path[index + 1] === from));

  function svgElement(tag, attributes, parent) {
    const element = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    parent.append(element);
    return element;
  }

  const landing = .9;
  const flightTime = 530;

  function moveValue(marker, [x, y], [endX, endY], delay) {
    const position = (left, top) => `translate(${left}px, ${top}px)`;
    const origin = position(x, y);
    const destination = position(endX, endY);
    return marker.animate([
      { transform: origin, opacity: 0 },
      { transform: origin, opacity: 1, offset: .12 },
      { transform: position(x + (endX - x) * .58, y + (endY - y) * .32), opacity: 1, offset: .48 },
      { transform: destination, opacity: 1, offset: landing },
      { transform: destination, opacity: 0 }
    ], { delay, duration: flightTime });
  }

  function valueBadges(graph, nodes, callouts) {
    const layer = svgElement("g", { "aria-hidden": "true" }, graph);
    let animations = [];
    const fadeIn = (node, delay, duration = 170) => animations.push(node.animate([
      { opacity: 0 }, { opacity: 1 }
    ], { delay, duration, fill: "backwards", easing: "ease-out" }));

    return (flow, animate, stepOffset) => {
      animations.forEach(animation => animation.cancel());
      animations = [];
      layer.replaceChildren();
      if (!flow) return "";
      const sources = new Map();
      const destinations = [];
      const results = [];

      for (const [id, parts] of Object.entries(flow.badges)) {
        const [x, y] = callouts[id] ?? [nodes[id][0], nodes[id][1] + 29];
        const badge = svgElement("g", { class: "dfs-value-badge", transform: `translate(${x} ${y})` }, layer);
        const words = parts.map(part => {
          const content = typeof part === "string" ? part : String(part.value);
          // Fixed glyph widths reserve the same slot at every frame and viewport size.
          const width = Array.from(content).reduce((sum, glyph) => sum + (/[^\x00-\xff]/u.test(glyph) ? 12 : 7.2), 0);
          return { part, content, width };
        });
        const total = words.reduce((sum, word) => sum + word.width, 0);
        svgElement("rect", { x: -total / 2 - 6, y: -10, width: total + 12, height: 20, rx: 5 }, badge);
        let left = -total / 2;

        for (const [index, { part, content, width }] of words.entries()) {
          const center = left + width / 2;
          if (part.from) {
            svgElement("rect", { class: "dfs-value-slot", x: left - 2, y: -7.5, width: width + 4, height: 15, rx: 3 }, badge);
          }
          const text = svgElement("text", { x: center, y: 4.4, textLength: width,
            lengthAdjust: "spacingAndGlyphs", "data-tone": part.tone ?? "" }, badge);
          text.textContent = content;
          const position = [x + center, y];
          if (part.from) destinations.push({ part, text, position });
          else if (part.after) results.push(text);
          else if (typeof part !== "string") sources.set(id, position);
          if (animate && id === flow.calculate) {
            fadeIn(text, stepOffset + 190 * Math.min(index, 2));
          }
          left += width;
        }
        if (animate && flow.calculate && id !== flow.calculate) fadeIn(badge, stepOffset + 120);
      }

      if (animate) {
        const launch = stepOffset + (flow.calculate ? 720 : 170);
        for (const { part, text, position } of destinations) {
          const token = svgElement("g", { class: "dfs-value-token" }, layer);
          svgElement("circle", { r: 9.5 }, token);
          svgElement("text", { y: 4.4 }, token).textContent = part.value;
          animations.push(moveValue(token, sources.get(part.from) ?? nodes[part.from].slice(0, 2), position, launch));
          fadeIn(text, launch + flightTime * landing, flightTime * (1 - landing));
        }
        for (const result of results) fadeIn(result, launch + flightTime + 70);
      }
      return Object.values(flow.badges).map(parts => parts.map(part =>
        typeof part === "string" ? part : part.value).join("")).join("，");
    };
  }

  function drawGraph(stage, { nodes, edges, width = 320, height = 170, label, callouts = {} }) {
    const graph = svgElement("svg", { viewBox: `0 0 ${width} ${height}`, class: "dfs-demo-graph", role: "img", "aria-label": label }, stage);
    const lines = edges.map(([from, to]) => {
      const [x1, y1] = nodes[from];
      const [x2, y2, value] = nodes[to];
      return { from, to, element: svgElement("line", { x1, y1, x2, y2, class: value === "空" ? "is-empty" : "" }, graph) };
    });
    const markers = Object.entries(nodes).map(([id, [x, y, value]]) => {
      const mark = svgElement("g", { transform: `translate(${x} ${y})`, class: "dfs-demo-node" }, graph);
      if (value === "空") mark.classList.add("is-empty");
      svgElement("circle", { r: 15 }, mark);
      svgElement("text", { y: 5, class: "dfs-demo-value" }, mark).textContent = value;
      const caption = svgElement("text", { y: 32, class: "dfs-demo-label" }, mark);
      return { id, mark, caption };
    });
    const dot = svgElement("circle", { r: 4, class: "dfs-demo-traveler", "aria-hidden": "true" }, graph);
    const showValues = valueBadges(graph, nodes, callouts);
    let flight;

    return ({ focus, kept = [], bad, labels = {}, path = [], move, flow }, animate) => {
      for (const { from, to, element } of lines) {
        element.classList.toggle("is-path", joins(path, from, to));
        element.classList.toggle("is-moving", Boolean(move && joins(move, from, to)));
      }
      for (const { id, mark, caption } of markers) {
        mark.classList.toggle("is-focus", id === focus);
        mark.classList.toggle("is-kept", kept.includes(id));
        mark.classList.toggle("is-bad", id === bad);
        caption.textContent = labels[id] ?? "";
      }
      flight?.cancel();
      const shouldMove = animate && !motion.matches;
      const showCursor = move && (!flow || flow.calculate);
      if (shouldMove && showCursor) {
        const [start, end] = move.map(id => nodes[id]);
        flight = dot.animate([
          { transform: `translate(${start[0]}px, ${start[1]}px)`, opacity: 0 },
          { opacity: 1, offset: .2 },
          { opacity: 1, offset: .8 },
          { transform: `translate(${end[0]}px, ${end[1]}px)`, opacity: 0 }
        ], { duration: 520, easing: "ease-in-out" });
      }
      const values = showValues(flow, shouldMove, showCursor ? 465 : 0);
      graph.setAttribute("aria-label", values ? `${label}。当前标记：${values}` : label);
    };
  }

  function drawBoard(stage, board) {
    const grid = document.createElement("div");
    grid.className = "dfs-demo-board";
    grid.setAttribute("role", "img");
    grid.style.setProperty("--columns", board[0].length);
    stage.append(grid);
    const cells = [...board.join("")].map(letter => {
      const cell = document.createElement("span");
      const note = document.createElement("small");
      cell.append(document.createTextNode(letter), note);
      grid.append(cell);
      return { cell, note, letter };
    });
    const token = document.createElement("div");
    token.className = "dfs-board-token";
    token.textContent = "#";
    token.setAttribute("aria-hidden", "true");
    grid.append(token);
    let flight;
    let arrival;
    return ({ focus, kept = [], flipped = [], restored, markFrom }, animate) => {
      flight?.cancel();
      window.clearTimeout(arrival);
      const passingMark = animate && !motion.matches && markFrom !== undefined;
      const values = cells.map(({ cell, note, letter }, i) => {
        const marked = kept.includes(i);
        const erased = flipped.includes(i);
        const value = erased ? "X" : marked && !restored ? "#" : letter;
        const pending = passingMark && i === focus;
        cell.firstChild.data = pending ? letter : value;
        cell.classList.toggle("is-wall", letter === "X");
        cell.classList.toggle("is-kept", marked && !pending);
        cell.classList.toggle("is-bad", erased);
        cell.classList.toggle("is-focus", i === focus);
        note.textContent = erased ? "翻转" : marked && restored ? "保留" : "";
        return value;
      });
      const columns = board[0].length;
      grid.setAttribute("aria-label", board.map((_, i) => values.slice(i * columns, (i + 1) * columns).join(" ")).join("；"));
      if (passingMark) {
        const origin = grid.getBoundingClientRect();
        const center = index => {
          const bounds = cells[index].cell.getBoundingClientRect();
          return [bounds.left - origin.left + bounds.width / 2, bounds.top - origin.top + bounds.height / 2];
        };
        const delay = 140;
        flight = moveValue(token, center(markFrom), center(focus), delay);
        arrival = window.setTimeout(() => {
          cells[focus].cell.firstChild.data = values[focus];
          cells[focus].cell.classList.add("is-kept");
        }, delay + flightTime * landing);
      }
    };
  }

  let stopActivePlayback;
  window.addEventListener("hashchange", () => stopActivePlayback?.());

  function mount(figure, demo) {
    figure.insertAdjacentHTML("beforeend", `
      <div class="dfs-demo-stage"></div>
      <div class="dfs-demo-feedback" aria-live="polite" aria-atomic="true">
        <ul class="dfs-demo-checks"></ul>
        <p></p>
      </div>
      <div class="dfs-demo-controls">
        <button type="button" data-dfs-prev>上一步</button>
        <button type="button" data-dfs-play>播放</button>
        <button type="button" data-dfs-next>下一步</button>
        <output aria-label="演示进度" aria-live="off"></output>
      </div>
      <details class="dfs-demo-code">
        <summary>对应代码</summary>
        <p class="dfs-demo-code-context" data-dfs-code-context></p>
        <pre data-code-pair><code class="language-python" data-code-language="python" data-dfs-code-current></code><code class="language-java" data-code-language="java" data-dfs-code-current></code></pre>
      </details>`);
    const stage = figure.querySelector(".dfs-demo-stage");
    const draw = demo.board ? drawBoard(stage, demo.board) : drawGraph(stage, demo);
    const steps = demo.steps;
    const list = figure.querySelector(".dfs-demo-checks");
    const note = figure.querySelector(".dfs-demo-feedback p");
    const codeContext = figure.querySelector("[data-dfs-code-context]");
    const currentCodes = figure.querySelectorAll("[data-dfs-code-current]");
    const codeBlocks = new Map([...figure.closest(".problem-card").querySelectorAll("[data-dfs-code]")].map(block => {
      const source = block.textContent;
      const indent = source.match(/^ +/)?.[0].length ?? 0;
      const lines = source.split("\n").map(line => line.slice(indent));
      const language = block.closest("[data-code-language]").dataset.codeLanguage;
      return [`${language}:${block.dataset.dfsCode}`, lines.join("\n")];
    }));
    const previous = figure.querySelector("[data-dfs-prev]");
    const play = figure.querySelector("[data-dfs-play]");
    const next = figure.querySelector("[data-dfs-next]");
    const fraction = figure.querySelector("output");
    let step = 0;
    let timer;

    function render(animate = false) {
      const frame = steps[step];
      draw(frame, animate);
      list.replaceChildren(...frame.checks.map((check, index) => {
        const item = document.createElement("li");
        item.textContent = check;
        if (index === frame.checks.length - 1 && frame.verdict) item.dataset.verdict = frame.verdict;
        return item;
      }));
      note.textContent = frame.note;
      const [block, context] = frame.code;
      codeContext.textContent = context;
      currentCodes.forEach(code => {
        code.textContent = codeBlocks.get(`${code.dataset.codeLanguage}:${block}`) ?? "";
      });
      previous.disabled = step === 0;
      next.disabled = step === steps.length - 1;
      play.textContent = timer ? "暂停" : next.disabled ? "重播" : "播放";
      fraction.textContent = `${step + 1} / ${steps.length}`;
    }

    function stop() {
      if (!timer) return;
      window.clearTimeout(timer);
      timer = undefined;
      play.textContent = next.disabled ? "重播" : "播放";
      if (stopActivePlayback === stop) stopActivePlayback = undefined;
    }

    function schedule() {
      timer = window.setTimeout(() => {
        step += 1;
        render(true);
        if (next.disabled) stop();
        else schedule();
      }, steps[step].hold ? 3200 : 2300);
    }

    previous.addEventListener("click", () => {
      stop();
      step -= 1;
      render();
    });
    next.addEventListener("click", () => {
      stop();
      step += 1;
      render(true);
    });
    play.addEventListener("click", () => {
      if (timer) {
        stop();
        return;
      }
      stopActivePlayback?.();
      if (next.disabled) step = 0;
      stopActivePlayback = stop;
      schedule();
      render();
    });
    render();
  }

  for (const figure of document.querySelectorAll("[data-dfs-demo]")) {
    mount(figure, demos[figure.dataset.dfsDemo]);
  }
})();
