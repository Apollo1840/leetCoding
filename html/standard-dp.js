const fibValues = [0, 1];
for (let i = 2; i <= 8; i += 1) {
  fibValues.push(fibValues[i - 2] + fibValues[i - 1]);
}

const coinValues = [1, 3, 4];
const coinCounts = [0];
for (let amount = 1; amount <= 9; amount += 1) {
  const candidates = coinValues.filter((coin) => coin <= amount);
  coinCounts.push(1 + Math.min(...candidates.map((coin) => coinCounts[amount - coin])));
}

function buildLisTable(nums) {
  const lengths = nums.map(() => 1);
  const counts = nums.map(() => 1);
  for (let i = 0; i < nums.length; i += 1) {
    for (let j = 0; j < i; j += 1) {
      if (nums[j] >= nums[i]) continue;
      const nextLength = lengths[j] + 1;
      if (nextLength > lengths[i]) {
        lengths[i] = nextLength;
        counts[i] = counts[j];
      } else if (nextLength === lengths[i]) {
        counts[i] += counts[j];
      }
    }
  }
  return { lengths, counts };
}

const lisValues = [3, 1, 4, 2, 5, 2];
const { lengths: lisLengths } = buildLisTable(lisValues);
const lisCountValues = [1, 3, 2, 4];
const { lengths: exampleLengths, counts: exampleCounts } = buildLisTable(lisCountValues);

const stairCosts = [10, 15, 20];
const stairTotals = [0, 0];
for (let i = 2; i <= stairCosts.length; i += 1) {
  stairTotals.push(Math.min(stairTotals[i - 1] + stairCosts[i - 1], stairTotals[i - 2] + stairCosts[i - 2]));
}

const houses = [4, 2, 1, 5];
const houseTotals = [0, houses[0]];
for (let i = 2; i <= houses.length; i += 1) {
  houseTotals.push(Math.max(houseTotals[i - 1], houseTotals[i - 2] + houses[i - 1]));
}

const squares = [1, 4, 9];
const squareCounts = [0];
for (let total = 1; total <= 13; total += 1) {
  const sources = squares.filter((square) => square <= total).map((square) => total - square);
  squareCounts.push(1 + Math.min(...sources.map((index) => squareCounts[index])));
}

const orderedSums = [1];
for (let total = 1; total <= 6; total += 1) {
  orderedSums.push(orderedSums[total - 1] + (orderedSums[total - 2] ?? 0));
}

function divisorSources(value) {
  const sources = [];
  for (let move = 1; move < value; move += 1) {
    if (value % move === 0) sources.push(value - move);
  }
  return sources;
}

const divisorWins = [null, false];
for (let value = 2; value <= 10; value += 1) {
  divisorWins.push(divisorSources(value).some((index) => !divisorWins[index]));
}

const divisibleValues = [1, 2, 4, 8, 9];
const divisibleLengths = divisibleValues.map(() => 1);
const divisiblePrevious = divisibleValues.map(() => -1);
const divisibleSources = divisibleValues.map((value, i) =>
  divisibleValues.slice(0, i).flatMap((earlier, j) => value % earlier === 0 ? [j] : []));
for (const [i, sources] of divisibleSources.entries()) {
  for (const j of sources) {
    if (divisibleLengths[j] + 1 > divisibleLengths[i]) {
      divisibleLengths[i] = divisibleLengths[j] + 1;
      divisiblePrevious[i] = j;
    }
  }
}

const wordText = "catsdogcats";
const wordList = ["cat", "cats", "dog", "sand"];
const wordSet = new Set(wordList);
const maxWordLength = Math.max(...wordList.map((word) => word.length));

function decodeChoices(digits, i, counts) {
  const single = digits.slice(i - 1, i);
  const pair = digits.slice(i - 2, i);
  return [
    { label: `取一位「${single}」`, index: i - 1, allowed: single !== "0" },
    {
      label: i >= 2 ? `取两位「${pair}」` : "取两位",
      index: i - 2,
      allowed: i >= 2 && Number(pair) >= 10 && Number(pair) <= 26,
    },
  ].map((choice) => ({ ...choice, count: choice.allowed ? counts[choice.index] : 0 }));
}

function wordChoices(i, mode) {
  if (mode === "words") {
    return wordList.map((word) => {
      const index = i - word.length;
      return { index, word, match: index >= 0 && wordText.slice(index, i) === word };
    });
  }
  const start = mode === "hybrid" ? Math.max(0, i - maxWordLength) : 0;
  return Array.from({ length: i - start }, (_, offset) => {
    const index = start + offset;
    const word = wordText.slice(index, i);
    return { index, word, match: wordSet.has(word) };
  });
}

const wordReachable = [true];
for (let i = 1; i <= wordText.length; i += 1) {
  wordReachable.push(wordChoices(i, "words").some(({ index, match }) => match && wordReachable[index]));
}

const demos = {
  fib: {
    min: 2, max: 8, start: 5, label: "当前下标 i",
    draw(i) {
      return {
        values: fibValues.slice(0, i + 1),
        sources: [i - 2, i - 1],
        result: `读取 dp[${i - 2}] 和 dp[${i - 1}] → ${fibValues[i - 2]} + ${fibValues[i - 1]} = ${fibValues[i]}。`,
      };
    },
  },
  stairs: {
    min: 2, max: 7, start: 4, label: "当前台阶 i",
    draw(i) {
      const values = fibValues.slice(1, i + 2);
      return {
        values,
        sources: [i - 2, i - 1],
        result: `走两级的 ${values[i - 2]} 种和走一级的 ${values[i - 1]} 种相加，共 ${values[i]} 种。地面的 dp[0] = 1 表示一种空走法。`,
      };
    },
  },
  stairCost: {
    min: 2, max: stairCosts.length, start: stairCosts.length, label: "到达下标 i",
    hint: "台阶费用为 10、15、20，下标从 0 开始。到达下标 3 就到了楼顶。",
    draw(i) {
      return {
        values: stairTotals.slice(0, i + 1),
        sources: [i - 2, i - 1],
        notes: [...stairCosts, "楼顶"].slice(0, i + 1),
        result: `从 ${i - 2} 出发需要 ${stairTotals[i - 2]} + ${stairCosts[i - 2]}，从 ${i - 1} 出发需要 ${stairTotals[i - 1]} + ${stairCosts[i - 1]}，取较小值 ${stairTotals[i]}。`,
      };
    },
  },
  robbery: {
    min: 2, max: houses.length, start: houses.length, label: "房屋数 i",
    hint: "房屋金额依次为 4、2、1、5。dp[i] 是前 i 间房的最高收益。",
    draw(i) {
      return {
        values: houseTotals.slice(0, i + 1),
        sources: [i - 2, i - 1],
        notes: ["∅", ...houses.slice(0, i)],
        result: `选第 ${i} 间，收益是 dp[${i - 2}] + ${houses[i - 1]} = ${houseTotals[i - 2] + houses[i - 1]}。跳过它，收益是 dp[${i - 1}] = ${houseTotals[i - 1]}。取较大值 ${houseTotals[i]}。`,
      };
    },
  },
  decode: {
    min: 1, max: 3, start: 2, label: "前缀长度 i", digits: true,
    draw(i, digits) {
      const counts = [1];
      for (let end = 1; end < i; end += 1) {
        const choices = decodeChoices(digits, end, counts);
        counts.push(choices[0].count + choices[1].count);
      }
      const choices = decodeChoices(digits, i, counts);
      const total = choices[0].count + choices[1].count;
      return {
        values: [...counts, total],
        sources: choices.filter(({ allowed }) => allowed).map(({ index }) => index),
        notes: ["∅", ...digits.slice(0, i)],
        result: choices.map(({ label, allowed, count }) => `${label}${allowed ? `贡献 ${count} 种` : "不合法"}`).join("，")
          + `。合计 ${total} 种。`,
      };
    },
  },
  coins: {
    min: 1, max: 9, start: 6, label: "目标金额",
    hint: "面额为 1、3、4。每个前驱代表一种最后放入的硬币。",
    draw(amount) {
      const sources = coinValues.filter((coin) => coin <= amount).map((coin) => amount - coin);
      const readable = sources.map((index) => `dp[${index}] + 1 = ${coinCounts[index] + 1}`);
      return {
        values: coinCounts.slice(0, amount + 1),
        sources,
        result: `对 ${readable.join("、")} 取最小值，最少 ${coinCounts[amount]} 枚。`,
      };
    },
  },
  squares: {
    min: 1, max: 13, start: 13, label: "目标和 i",
    hint: "每个箭头对应减去一个合法的平方数。幅度不同，但每条来路都只增加一项。",
    draw(i) {
      const sources = squares.filter((square) => square <= i).map((square) => i - square);
      return {
        values: squareCounts.slice(0, i + 1),
        sources,
        result: `比较 ${sources.map((index) => `dp[${index}] + 1 = ${squareCounts[index] + 1}`).join("、")}，最少需要 ${squareCounts[i]} 项。`,
      };
    },
  },
  orderedSums: {
    min: 1, max: 6, start: 3, label: "目标和 i",
    hint: "可以反复选 1 或 2。dp[0] = 1 表示空序列。",
    draw(i) {
      const sources = i === 1 ? [0] : [i - 1, i - 2];
      const ways = sources.map((index) => `末项是 ${i - index} 的有 ${orderedSums[index]} 种`);
      return {
        values: orderedSums.slice(0, i + 1),
        sources,
        result: `${ways.join("，")}，合计 ${orderedSums[i]} 种。每个序列只归到自己的末项。`,
      };
    },
  },
  lis: {
    min: 0, max: lisValues.length - 1, start: 3, label: "当前下标 i",
    draw(i) {
      const notes = lisValues.slice(0, i + 1);
      const sources = notes.flatMap((value, j) => value < lisValues[i] ? [j] : []);
      return {
        values: lisLengths.slice(0, i + 1),
        sources,
        notes,
        result: sources.length
          ? `找到 ${sources.length} 个更小的前驱 → 选最长的链再接上 ${lisValues[i]}，结果是 ${lisLengths[i]}。`
          : `没有更小的历史元素 → ${lisValues[i]} 自己形成长度为 1 的序列。`,
      };
    },
  },
  divisors: {
    min: 1, max: 10, start: 6, label: "黑板上的数 i",
    draw(i) {
      const sources = divisorSources(i);
      const winningMove = sources.find((index) => !divisorWins[index]);
      return {
        values: divisorWins.slice(0, i + 1).map((value) => value === null ? "—" : value ? "胜" : "负"),
        sources,
        result: winningMove === undefined
          ? i === 1 ? "没有可减的真因数，当前玩家必败。" : "每个合法落点都是对手的必胜态，当前玩家必败。"
          : `可以减去 ${i - winningMove}，把对手送到 dp[${winningMove}] 的必败态，因此当前玩家必胜。`,
      };
    },
  },
  divisibleSubset: {
    min: 0, max: divisibleValues.length - 1, start: divisibleValues.length - 1, label: "当前下标 i",
    hint: "方块下是排序后的数值。只有能整除当前值的历史元素可以接到当前格。",
    draw(i) {
      const values = divisibleLengths.slice(0, i + 1);
      let tail = values.indexOf(Math.max(...values));
      const subset = [];
      while (tail !== -1) {
        subset.unshift(divisibleValues[tail]);
        tail = divisiblePrevious[tail];
      }
      return {
        values,
        sources: divisibleSources[i],
        notes: divisibleValues.slice(0, i + 1),
        result: `以 ${divisibleValues[i]} 结尾的最长链长度为 ${values[i]}。扫描到这里，沿全局最长链的前驱回溯，可得到 ${subset.join(" → ")}。`,
      };
    },
  },
  lisCount: {
    min: 0, max: lisCountValues.length - 1, start: lisCountValues.length - 1, label: "当前下标 i",
    hint: "每格写作「长度 / 个数」，格下是对应的数组值。",
    draw(i) {
      const notes = lisCountValues.slice(0, i + 1);
      const sources = notes.flatMap((value, j) => value < lisCountValues[i] ? [j] : []);
      return {
        values: exampleLengths.slice(0, i + 1).map((length, j) => `${length} / ${exampleCounts[j]}`),
        sources,
        notes,
        result: sources.length
          ? `比较所有可接前驱的长度，只累加能接出当前最长长度的方案。以 ${lisCountValues[i]} 结尾的最长长度为 ${exampleLengths[i]}，共有 ${exampleCounts[i]} 种。`
          : `${lisCountValues[i]} 自己形成长度为 1 的序列，只有 1 种。`,
      };
    },
  },
  words: {
    min: 1, max: wordText.length, start: 7, label: "前缀长度 i", modes: true,
    hint: "字符串是 catsdogcats。词表是 cat、cats、dog、sand。",
    draw(i, mode) {
      const candidates = wordChoices(i, mode);
      const matches = candidates.filter(({ index, match }) => match && wordReachable[index]);
      const matchesText = matches.map(({ index, word }) => `从 dp[${index}] 接「${word}」`).join("、");
      return {
        values: wordReachable.slice(0, i + 1).map((value) => value ? "真" : "假"),
        sources: matches.map(({ index }) => index),
        notes: ["∅", ...wordText.slice(0, i)],
        result: `这一格检查 ${candidates.length} 个候选。${matchesText ? `${matchesText}，可以拆分。` : "没有可接的词，无法拆分。"}`,
      };
    },
  },
  bits: {
    min: 0, max: 31, start: 13, label: "当前整数 i",
    draw(i) {
      if (i === 0) {
        return {
          bits: "0",
          values: [0],
          sources: [],
          result: "0 的计数是初值，直接记为 0。",
        };
      }
      const bits = i.toString(2);
      const shifted = i >> 1;
      const before = shifted.toString(2);
      const count = [...before].filter((bit) => bit === "1").length;
      const last = i & 1;
      return {
        bits,
        values: Array.from({ length: i + 1 }, (_, index) => index.toString(2).replaceAll("0", "").length),
        sources: [shifted],
        result: `右移先读 dp[${shifted}] = ${count}，再补回最低位 ${last}，得到 dp[${i}] = ${count} + ${last} = ${count + last}。`,
      };
    },
  },
};

function createDemoElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createDiagramElement(tag, attributes, text) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  if (text !== undefined) element.textContent = text;
  return element;
}

function drawStateDiagram({ values, sources, notes, bits }) {
  const last = values.length - 1;
  const active = new Set(sources);
  const boxWidth = 46;
  const step = 54;
  const top = 60;
  const width = 16 + last * step + boxWidth;
  const height = notes ? 121 : 108;
  const center = (index) => 8 + index * step + boxWidth / 2;
  const description = values.map((value, index) => {
    const status = index === last ? "当前状态" : active.has(index) ? "前驱" : "未读取";
    return `dp[${index}] = ${value}，${status}${notes ? `，输入 ${notes[index]}` : ""}`;
  }).join("。");
  const svg = createDiagramElement("svg", {
    class: "dp-state-row",
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": description,
  });
  svg.style.width = `${Math.max(250, width * 1.4)}px`;
  svg.style.minWidth = `${width * .85}px`;

  for (const [index, value] of values.entries()) {
    const x = center(index);
    const tone = index === last ? "current" : active.has(index) ? "source" : "unused";
    const cell = createDiagramElement("g", { "data-tone": tone, "data-state": index });
    cell.append(
      createDiagramElement("rect", { x: x - boxWidth / 2, y: top, width: boxWidth, height: 38, rx: 5 }),
      createDiagramElement("text", { x, y: 75, class: "dp-row-index" }, `dp[${index}]`),
      createDiagramElement("text", { x, y: 91, class: "dp-row-value" }, value),
    );
    if (notes) {
      cell.append(createDiagramElement("text", { x, y: 114, class: "dp-row-note" }, notes[index]));
    }
    svg.append(cell);
  }

  const target = center(last);
  for (const index of active) {
    const x = center(index);
    const y = top - Math.min(71, 27 + (last - index) * 8);
    const d = `M${x} ${top} C${x} ${y} ${target} ${y} ${target} ${top}`;
    svg.append(createDiagramElement("path", { d, class: "dp-row-edge", "data-from": index }));
  }
  if (active.size) {
    const d = `M${target - 4} ${top - 6} L${target} ${top} L${target + 4} ${top - 6}`;
    svg.append(createDiagramElement("path", { d, class: "dp-row-edge" }));
  }

  const row = createDemoElement("div", "dp-row-scroll");
  row.append(svg);
  if (!bits) return [row];

  const strip = createDemoElement("div", "dp-bit-strip");
  strip.setAttribute("role", "group");
  strip.setAttribute("aria-label", `二进制 ${bits}，最后一格是最低位`);
  strip.append(...[...bits].map((bit) => createDemoElement("span", "", bit)));
  return [strip, row];
}

for (const figure of document.querySelectorAll("[data-standard-demo]")) {
  const demo = demos[figure.dataset.standardDemo];
  const controls = createDemoElement("div", "standard-demo-controls");
  if (demo.hint) figure.append(createDemoElement("p", "problem-visual-note", demo.hint));

  let extra;
  if (demo.digits || demo.modes) {
    const label = createDemoElement("label", "", demo.digits ? "数字串" : "寻找前驱的方式");
    extra = document.createElement(demo.digits ? "input" : "select");
    if (demo.digits) {
      extra.type = "text";
      extra.inputMode = "numeric";
      extra.maxLength = 10;
      extra.value = "106";
    } else {
      extra.add(new Option("Bounded · 枚举词", "words"));
      extra.add(new Option("Unbounded · 枚举切分点", "indices"));
      extra.add(new Option("Hybrid · 只检查词长范围", "hybrid"));
    }
    label.append(extra);
    controls.append(label);
  }

  const range = document.createElement("input");
  range.type = "range";
  range.min = demo.min;
  range.max = demo.max;
  range.value = demo.start;
  const selected = createDemoElement("span", "standard-demo-value");
  const rangeLabel = createDemoElement("label", "", demo.label);
  rangeLabel.append(range, selected);
  controls.append(rangeLabel);

  const tray = createDemoElement("div", "");
  const result = createDemoElement("p", "problem-visual-note");
  result.setAttribute("aria-live", "polite");
  figure.append(controls, tray, result);

  function update() {
    if (demo.digits) {
      const valid = /^[0-9]{1,10}$/.test(extra.value);
      extra.setAttribute("aria-invalid", String(!valid));
      range.disabled = !valid;
      if (!valid) {
        tray.replaceChildren();
        result.textContent = "请输入 1 到 10 位数字。";
        return;
      }
      range.max = extra.value.length;
    }

    const index = Number(range.value);
    const frame = demo.draw(index, extra?.value);
    selected.textContent = index;
    tray.replaceChildren(...drawStateDiagram(frame));
    result.textContent = frame.result;
  }

  controls.addEventListener("input", update);
  update();
  figure.querySelector("ol").hidden = true;
}
