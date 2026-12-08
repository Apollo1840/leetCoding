// Snapshots use row and column coordinates, including cells the selected update skips.
function frame(table, current, sources, note, options = {}) {
  return { table, current, sources, note, ...options };
}

function prefixTable(a, b, mode) {
  const table = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  if (mode === "edit") {
    for (let i = 0; i <= a.length; i += 1) table[i][0] = i;
    for (let j = 0; j <= b.length; j += 1) table[0][j] = j;
  } else if (mode === "count") {
    for (const row of table) row[0] = 1;
  }
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const diagonal = table[i - 1][j - 1];
      const above = table[i - 1][j];
      const left = table[i][j - 1];
      const equal = a[i - 1] === b[j - 1];
      switch (mode) {
        case "edit":
          table[i][j] = equal ? diagonal : 1 + Math.min(diagonal, above, left);
          break;
        case "suffix":
          table[i][j] = equal ? diagonal + 1 : 0;
          break;
        case "count":
          table[i][j] = above + (equal ? diagonal : 0);
          break;
        default:
          table[i][j] = equal ? diagonal + 1 : Math.max(above, left);
      }
    }
  }
  return table;
}

function prefixFrame(a, b, mode, [i, j], note) {
  const table = prefixTable(a, b, mode);
  const same = a[i - 1] === b[j - 1];
  const diagonal = [i - 1, j - 1];
  const above = [i - 1, j];
  const left = [i, j - 1];
  const sources = {
    edit: same ? [diagonal] : [above, left, diagonal],
    suffix: same ? [diagonal] : [],
    lcs: same ? [diagonal] : [above, left],
    count: same ? [above, diagonal] : [above],
  }[mode];
  // Empty-prefix boundaries are initialized before the nested loop.
  for (let r = i; r < table.length; r += 1) {
    for (let c = r === i ? j + 1 : 1; c < table[r].length; c += 1) table[r][c] = null;
  }
  return frame(table, [i, j], sources, note, { rows: ["∅", ...a], cols: ["∅", ...b] });
}

function board(table, current, sources, note, input, label) {
  return frame(table, current, sources, note, { input, label });
}

function rounds(before, after, current, sources, note, rows = ["上一轮", "本轮"]) {
  return frame([before, after], [1, current], sources, note, { rows });
}

const gridDemos = {
  256: [
    frame([[2, 5, 7], [8, 3, 6]], [1, 1], [[0, 0], [0, 2]],
      "第 2 间刷绿，上一间可以刷红或蓝。取 min(2, 7) + 1 = 3。",
      { rows: ["第 1 间", "第 2 间"], cols: ["红", "绿", "蓝"], label: "刷绿" }),
    frame([[2, 5, 7], [8, 3, 6]], [1, 0], [[0, 1], [0, 2]],
      "第 2 间改刷红，上一间可以刷绿或蓝。取 min(5, 7) + 3 = 8。",
      { rows: ["第 1 间", "第 2 间"], cols: ["红", "绿", "蓝"], label: "刷红" }),
  ],
  62: [
    frame([[1, 1, 1], [1, 2, 3]], [1, 2], [[0, 2], [1, 1]], "右下角读取上方的 1 和左方的 2，相加得 3。"),
    frame([[1, 1, 1], [1, 2, null]], [1, 1], [[0, 1], [1, 0]], "先算第二行中间格，两条来路各有 1 种，共 2 种。"),
  ],
  63: [
    board([[1, 0, 0], [1, 1, 1]], [1, 2], [[0, 2], [1, 1]], "上方 0 条、左方 1 条，合计 1 条。× 标出障碍。", [["", "×", ""], ["", "", ""]]),
    board([[1, 0, null], [null, null, null]], [0, 1], [], "当前格是障碍，直接置 0。", [["", "×", ""], ["", "", ""]]),
  ],
  221: [
    board([[1, 1, 0], [1, 2, null]], [1, 1], [[0, 0], [0, 1], [1, 0]], "上、左、左上三个边长都是 1。当前边长为 2，面积为 4。", [[1, 1, 0], [1, 1, 1]]),
    board([[1, 1, 0], [1, 2, 1]], [1, 2], [[0, 1], [0, 2], [1, 1]], "上方的边长为 0，限制了扩展。当前边长只有 1。", [[1, 1, 0], [1, 1, 1]]),
  ],
  329: [
    board([[3, 2], [4, 1]], [1, 0], [[0, 0], [1, 1]], "从数值 2 出发，可以接到数值 3 或 5。取较长的后续路径，长度为 4。", [[3, 4], [2, 5]]),
    board([[3, 2], [null, 1]], [0, 0], [[0, 1]], "从数值 3 出发，可以接到右边的 4。下面的 2 更小，留在灰格。", [[3, 4], [2, 5]]),
  ],
  72: [
    prefixFrame("cat", "cut", "edit", [2, 2], "a 和 u 不同，上、左、左上分别对应删除、插入和替换。最小代价是替换一次。"),
    prefixFrame("cat", "cut", "edit", [3, 3], "末尾都是 t，沿用左上角的 1。"),
  ],
  718: [
    prefixFrame([1, 2, 3, 2], [3, 2, 4], "suffix", [4, 2], "末项 2 相同，接在左上格的公共后缀 [3] 后，得到 [3, 2]。"),
    prefixFrame([1, 2, 3, 2], [3, 2, 4], "suffix", [4, 3], "末项 2 和 4 不同，这格归零。全表最大值仍为 2。"),
  ],
  1143: [
    prefixFrame("abdc", "adc", "lcs", [4, 3], "两边的 c 相同，所以把左上格的长度 2 加 1，得到 3。"),
    prefixFrame("abdc", "adc", "lcs", [2, 2], "b 和 d 不同，比较去掉哪一边的末字符，取上格和左格中的较大值。"),
  ],
  583: [
    prefixFrame("seat", "heat", "lcs", [4, 4], "共同保留 eat，LCS 长度是 3。两边各删 1 个字符，共删 2 个。"),
  ],
  97: [
    frame([["真", "假", "假"], ["真", "真", "假"], ["假", "真", "真"]], [2, 2], [[2, 1]],
      "目标 abcd 的末字符 d 来自第二个串，读取左格。上格留在原位。",
      { rows: ["∅", "a", "c"], cols: ["∅", "b", "d"] }),
    frame([["真", "假", "假"], ["真", "真", "假"], ["假", "真", null]], [2, 1], [[1, 1]],
      "目标前缀 abc 的末字符 c 来自第一个串，读取上格。",
      { rows: ["∅", "a", "c"], cols: ["∅", "b", "d"] }),
  ],
  115: [
    prefixFrame("aab", "ab", "count", [3, 2], "末尾都是 b。跳过 b 的方案数为 0，选 b 的方案数为 2，合计 2 种。"),
    prefixFrame("aab", "ab", "count", [2, 1], "前两个 a 均可选。上格的 1 种是跳过第二个 a，左上格的 1 种是选它。"),
  ],
  5: [
    frame([
      ["真", "假", "假", "假", "假", "真"],
      [null, "真", "假", "假", "真", "假"],
      [null, null, "真", "真", "假", "假"],
      [null, null, null, "真", "假", "假"],
      [null, null, null, null, "真", "假"],
      [null, null, null, null, null, "真"],
    ], [0, 5], [[1, 4]], "观察子串 eksske。两端是 e，内部 kssk 已判为回文，因此整个区间成立。",
    { rows: [..."eksske"], cols: [..."eksske"] }),
  ],
  1155: [
    frame([[1, 0, 0, 0, 0], [0, 1, 1, 1, 1], [0, 0, 1, 2, 3]], [2, 4], [[1, 1], [1, 2], [1, 3]],
      "最后一枚骰子掷出 3、2、1 时，上一轮分别需要凑出 1、2、3，合计 3 种。",
      { rows: ["0 枚", "1 枚", "2 枚"] }),
  ],
  821: [
    frame([[ "∞", 0, 1, 2, 0], [1, 0, 1, 1, 0], [1, 0, 2, 1, 0]], [1, 3], [[0, 3], [2, 3]],
      "下标 3 到左边的 x 有 2 格，到右边的 x 有 1 格。两趟合并后取 1。",
      { rows: ["从左看", "合并结果", "从右看"], cols: [..."axaax"] }),
  ],
  542: [
    board([[0, 1, 1], [1, 1, 0]], [0, 2], [[1, 2]], "回扫右上格，下方的 0 给出距离 1，比正扫得到的 2 更小。", [[0, 1, 1], [1, 1, 0]], "第二趟：从右下回扫"),
    board([[0, 1, 2], [1, 2, 0]], [0, 2], [[0, 1]], "正扫右上格时，只有左侧入口。左格距离为 1，再走一步暂得 2。", [[0, 1, 1], [1, 1, 0]], "第一趟：从左上正扫"),
  ],
  knapsack: [
    rounds([0, 0, 3, 3, 3, 3], [0, 0, 3, 5, 5, 8], 5, [[0, 5], [0, 2]],
      "加入重量 3、价值 5 的物品。跳过读旧 dp[5]，选它读旧 dp[2] 再加 5，取较大值 8。"),
  ],
  518: [
    rounds([1, 1, 1, 1, 1], [1, 1, 2, 2, 3], 4, [[0, 4], [1, 2]],
      "加入面额 2。旧 dp[4] 的 1 种不用 2，本轮 dp[2] 的 2 种可以再接一个 2，合计 3 种。",
      ["仅用 1", "加入 2"]),
  ],
  474: [
    frame([[0, 0], [1, 1], [0, 1], [1, 2]], [3, 1], [[1, 1], [1, 0]],
      "加入字符串 1。旧容量 (1,1) 跳过它有 1 个，旧容量 (1,0) 选它后有 2 个。",
      { rows: ["旧：0 个零", "旧：1 个零", "新：0 个零", "新：1 个零"], cols: ["0 个一", "1 个一"] }),
  ],
  416: [
    rounds(["真", "真", "真", "真", "假", "假"], ["真", "真", "真", "真", "真", "真"], 5, [[0, 5], [0, 2]],
      "已有 1、2 时，和 5 未可达。加入 3 后，旧和 2 可达，所以新和 5 可达。",
      ["已有 1、2", "加入 3"]),
  ],
  494: [
    rounds([1, 0, 1, 0, 1, 0, 1, 0, 0], [1, 0, 1, 0, 2, 0, 2, 0, 1], 8, [[0, 8], [0, 4]],
      "处理最后一个 2 时，选正号会使增量增加 4。要到增量 8，就读取旧增量 4，最终有 1 种。",
      ["前两个数", "加入末尾 2"]),
  ],
  55: [
    frame([[2, 4, null, null, null], [2, 4, 2, 4, 8]], [0, 1], [[0, 0], [1, 1]],
      "扫描到下标 1。它在旧边界 2 内，能把边界推到 1 + 3 = 4，已经覆盖终点。",
      { rows: ["最远边界", "i + nums[i]"], cols: [0, 1, 2, 3, 4] }),
  ],
  45: [
    frame([[2, 4, 4], [2, 2, 4], [1, 1, 2]], [1, 2], [[0, 2], [1, 1]],
      "扫描完下标 2，走到了原来的层右边界。把下一层最远下标 4 设为新边界，跳数增至 2。",
      { rows: ["farthest", "end", "跳数"], cols: ["扫完 0", "扫完 1", "扫完 2"] }),
  ],
  464: [
    frame([["胜", "胜", "胜"], [null, "负", null]], [1, 1], [[0, 0], [0, 1], [0, 2]],
      "目标是 4。不论先取 1、2 还是 3，对手都有一步必胜，故空集合对先手为必败态。",
      { rows: ["对手", "先手"], cellLabels: [["001 · {1}", "010 · {2}", "100 · {3}"], ["", "000 · ∅", ""]] }),
  ],
};

function drawGridFrame({ table, current, sources, rows, cols, input, cellLabels }) {
  const columns = table[0].length;
  const boxWidth = 52;
  const boxHeight = 35;
  const stepX = 73;
  const stepY = input ? 73 : 62;
  const center = ([r, c]) => [118 + c * stepX, 56 + r * stepY];
  const width = 118 + (columns - 1) * stepX + 39;
  const height = 56 + (table.length - 1) * stepY + (input ? 44 : 30);
  const selected = new Set(sources.map((cell) => cell.join()));
  const selectedKey = current.join();
  const cellLabel = (r, c) => cellLabels?.[r]?.[c] ?? `[${r},${c}]`;
  const found = table.flatMap((row, r) => row.flatMap((value, c) => {
    if (value === null) return [];
    const key = [r, c].join();
    const type = key === selectedKey ? "，当前格" : selected.has(key) ? "，前驱" : "";
    return [`${rows?.[r] ?? ""} ${cellLabel(r, c)} = ${value}${type}`];
  }));
  const svg = createDiagramElement("svg", {
    class: "dp-state-row dp-state-grid", viewBox: `0 0 ${width} ${height}`,
    role: "img", "aria-label": found.join("。"),
  });
  svg.style.width = `${width * 1.2}px`;
  svg.style.minWidth = `${width * 0.9}px`;
  for (let c = 0; c < columns; c += 1) {
    svg.append(createDiagramElement("text", { x: center([0, c])[0], y: 19, class: "dp-row-note" }, cols?.[c] ?? c));
  }

  for (const [r, values] of table.entries()) {
    svg.append(createDiagramElement("text", { x: 80, y: center([r, 0])[1] + 4, class: "dp-grid-row-label" }, rows?.[r] ?? r));
    for (const [c, value] of values.entries()) {
      const [x, y] = center([r, c]);
      const key = [r, c].join();
      const tone = key === selectedKey ? "current" : selected.has(key) ? "source" : "unused";
      const cell = createDiagramElement("g", { "data-state": key, "data-tone": tone });
      cell.append(
        createDiagramElement("rect", { x: x - boxWidth / 2, y: y - boxHeight / 2, width: boxWidth, height: boxHeight, rx: 5 }),
        createDiagramElement("text", { x, y: y - 3, class: "dp-row-index" }, cellLabel(r, c)),
        createDiagramElement("text", { x, y: y + 11, class: "dp-row-value" }, value ?? "—"),
      );
      if (input && input[r][c] !== "") {
        cell.append(createDiagramElement("text", { x: x + 17, y: y + 30, class: "dp-row-note" }, input[r][c]));
      }
      svg.append(cell);
    }
  }

  const [tx, ty] = center(current);
  for (const source of sources) {
    const [sx, sy] = center(source);
    const horizontal = sy === ty;
    const direction = Math.sign(horizontal ? tx - sx : ty - sy);
    const wide = horizontal && Math.abs(tx - sx) > stepX;
    const x1 = horizontal && !wide ? sx + direction * boxWidth / 2 : sx;
    const x2 = horizontal && !wide ? tx - direction * boxWidth / 2 : tx;
    const y1 = wide ? sy - boxHeight / 2 : horizontal ? sy : sy + direction * boxHeight / 2;
    const y2 = wide ? ty - boxHeight / 2 : horizontal ? ty : ty - direction * boxHeight / 2;
    const middle = wide ? y1 - 26 : (y1 + y2) / 2;
    let d = horizontal && !wide
      ? `M${x1} ${y1} H${x2}`
      : `M${x1} ${y1} C${x1} ${middle} ${x2} ${middle} ${x2} ${y2}`;
    if (Math.abs(ty - sy) > stepY) {
      const gutter = tx + boxWidth / 2 + 5;
      const exit = y1 + direction * 16;
      const enter = y2 - direction * 16;
      d = `M${sx} ${y1} Q${sx} ${exit} ${gutter} ${exit} V${enter} Q${tx} ${enter} ${tx} ${y2}`;
    }
    const head = horizontal && !wide
      ? `M${x2 - direction * 5} ${y2 - 4} L${x2} ${y2} L${x2 - direction * 5} ${y2 + 4}`
      : `M${x2 - 4} ${y2 - (wide ? 1 : direction) * 5} L${x2} ${y2} L${x2 + 4} ${y2 - (wide ? 1 : direction) * 5}`;
    svg.append(createDiagramElement("path", { d: `${d} ${head}`, class: "dp-row-edge", "data-from": source.join() }));
  }
  const scroll = createDemoElement("div", "dp-row-scroll");
  scroll.append(svg);
  return scroll;
}

for (const figure of document.querySelectorAll("[data-grid-demo]")) {
  const frames = gridDemos[figure.dataset.gridDemo];
  const region = createDemoElement("div", "");
  const note = createDemoElement("p", "problem-visual-note");
  const show = (index) => {
    region.replaceChildren(drawGridFrame(frames[index]));
    note.textContent = frames[index].note;
  };

  if (frames.length > 1) {
    const controls = createDemoElement("div", "standard-demo-controls");
    const label = createDemoElement("label", "", "查看状态");
    const select = document.createElement("select");
    for (const [index, { current, label: optionLabel }] of frames.entries()) {
      select.add(new Option(optionLabel ?? `[${current.join(", ")}]`, index));
    }
    note.setAttribute("aria-live", "polite");
    select.addEventListener("change", () => show(Number(select.value)));
    label.append(select);
    controls.append(label);
    figure.append(controls);
  }
  show(0);
  figure.append(region, note);
  figure.querySelector("ol, .dp-state-diagram").hidden = true;
}
