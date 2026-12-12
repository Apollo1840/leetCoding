function twoSumFrames() {
  const values = [2, 7, 11, 15];
  const frames = [];
  let left = 0;
  let right = values.length - 1;
  while (left < right) {
    const total = values[left] + values[right];
    const move = total > 9 ? "太大，right 左移。" : total < 9 ? "太小，left 右移。" : "找到答案，返回 [1, 2]。";
    frames.push({
      values, marks: [["left", left], ["right", right]], start: left, end: right + 1,
      note: `${values[left]} + ${values[right]} = ${total}。${move}`,
    });
    if (total === 9) break;
    if (total < 9) left += 1;
    else right -= 1;
  }
  return frames;
}

function dedupFrames() {
  const values = [1, 1, 2, 2, 3];
  const frames = [];
  let slow = 0;
  for (const [fast, value] of values.entries()) {
    const keep = slow === 0 || values[slow - 1] !== value;
    frames.push({
      values: [...values], marks: [["slow", slow], ["fast", fast]], start: 0, end: slow,
      note: keep ? `读到新值 ${value}，写进下标 ${slow}。slow 和 fast 都前进一步。` : `${value} 和有效前缀的最后一项相同。只推进 fast。`,
    });
    if (keep) {
      values[slow] = value;
      slow += 1;
    }
  }
  frames.push({ values, marks: [["slow", slow]], start: 0, end: slow, note: "扫描结束。有效前缀是 [1, 2, 3]，返回 3。" });
  return frames;
}

function windowFrames() {
  const values = [..."abcb"];
  const subs = new Set();
  const frames = [];
  let left = 0;
  let best = 0;

  function record(right, end, note) {
    frames.push({
      values, marks: [["l", left], ["r", right]], start: left, end, subs: [...subs], note,
    });
  }

  record(0, 0, "窗口为空，准备读入第一个字符。");
  for (const [right, char] of values.entries()) {
    if (subs.has(char)) {
      record(right, right, `r 读到重复的 ${char}，停在原地，开始从左端移出字符。`);
    }
    while (subs.has(char)) {
      const removed = values[left];
      subs.delete(removed);
      left += 1;
      const next = subs.has(char) ? `${char} 仍在 subs 中，l 还要右移。` : `现在可以收进新的 ${char}。`;
      record(right, right, `移出 ${removed}，l 右移。 ${next}`);
    }
    subs.add(char);
    best = Math.max(best, right - left + 1);
    record(right, right + 1, `收进 ${char}，窗口是 ${values.slice(left, right + 1).join("")}，当前最长为 ${best}。`);
  }
  return frames;
}

function insertionFrames(target = 3) {
  const values = [1, 3, 3, 5, 7, 9];
  const frames = [];
  let left = 0;
  let right = values.length;
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    const tooSmall = values[mid] < target;
    frames.push({
      values, marks: [["mid", mid]], start: left, end: right,
      note: tooSmall
        ? `${values[mid]} < ${target}，左线越过这格，left = ${mid + 1}。`
        : `${values[mid]} ≥ ${target}，右线移到这格前，right = ${mid}。`,
    });
    if (tooSmall) left = mid + 1;
    else right = mid;
  }
  frames.push({
    values, marks: [], start: left, end: right,
    note: `两线重合，返回 ${left}。${target} 应插在${left === values.length ? "数组末尾" : "第一个 " + values[left] + " 前面"}。`,
  });
  return frames;
}

function drawBoundaries(row, left, right, length) {
  for (let i = 0; i <= length; i++) {
    const gap = pointerElement("li", "bs-gap", i);
    gap.style.left = `${100 * i / length}%`;
    if (i === left || i === right) {
      gap.dataset.label = left === right ? "L=R" : i === left ? "left" : "right";
    }
    row.append(gap);
  }
}

function kokoFrames() {
  const piles = [3, 6, 7, 11];
  const values = Array.from({ length: 11 }, (_, index) => index + 1);
  const frames = [];
  let left = 1;
  let right = piles[3];
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    const costs = piles.map((pile) => Math.ceil(pile / mid));
    const hours = costs.reduce((total, cost) => total + cost, 0);
    frames.push({
      values, marks: [["left", left - 1], ["mid", mid - 1], ["right", right - 1]], start: left - 1, end: right,
      note: `速度 ${mid} 时，各堆耗时 ${costs.join(" + ")} = ${hours}。 ${hours <= 8 ? "能按时完成，保留 mid 并收缩右端。" : "超时，排除 mid 及更慢的速度。"}`,
    });
    if (hours <= 8) right = mid;
    else left = mid + 1;
  }
  frames.push({ values, marks: [["left = right", left - 1]], start: left - 1, end: left, note: "候选区间只剩速度 4，即最小可行速度。" });
  return frames;
}

function meetingFrames() {
  const starts = [0, 1, 3, 4, 8];
  const ends = [3, 5, 6, 7, 10];
  const values = [...starts, ...ends];
  const frames = [];
  let i = 0;
  let j = 0;
  let peak = 0;

  function record(action) {
    const marks = [];
    if (i < starts.length) {
      marks.push(["i", i], ["j", starts.length + j]);
    }
    frames.push({
      values, marks, consumed: [i, j],
      note: `${action} 当前占用 ${i} − ${j} = ${i - j} 间，峰值 ${peak} 间。`,
    });
  }

  record("两根指针指向各自下一件事。");
  while (i < starts.length) {
    const start = starts[i];
    const end = ends[j];
    if (start < end) {
      i += 1;
      peak = Math.max(peak, i - j);
      record(i === starts.length ? `时刻 ${start}，最后一场开始，扫描结束。` : `时刻 ${start}，开始一场，i 前进。`);
    } else {
      j += 1;
      record(start === end ? `同为 ${end}，先释放一间房。j 前进，i 留在原处。` : `时刻 ${end}，结束一场，j 前进。`);
    }
  }
  return frames;
}

const pointerDemos = {
  "pointer-253": meetingFrames,
  "pointer-167": twoSumFrames,
  "pointer-26": dedupFrames,
  "pointer-3": windowFrames,
  "pointer-35": insertionFrames,
  "pointer-875": kokoFrames,
};

function pointerElement(tag, className, value) {
  const element = document.createElement(tag);
  element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

for (const figure of document.querySelectorAll("[data-pointer-demo]")) {
  const targets = figure.querySelector("[data-targets]");
  let frames = pointerDemos[figure.dataset.pointerDemo]();
  const row = pointerElement("ol", "pointer-track");
  row.setAttribute("aria-label", "从左到右的数组格和指针");
  if (figure.dataset.pointerDemo === "pointer-253") {
    row.classList.add("meeting-track");
    row.setAttribute("aria-label", "上排是开始时间，下排是结束时间，绿色表示已处理");
  }
  const controls = pointerElement("div", "pointer-controls");
  const previous = pointerElement("button", "", "上一步");
  const next = pointerElement("button", "", "下一步");
  const count = pointerElement("span", "pointer-count");
  const note = pointerElement("p", "problem-visual-note");
  note.setAttribute("aria-live", "polite");
  controls.append(previous, count, next);
  if (targets) {
    targets.hidden = false;
    row.classList.add("bs-track");
    row.setAttribute("aria-label", "数组与插入位置");
    for (const button of targets.querySelectorAll("button")) {
      button.addEventListener("click", () => {
        targets.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
        frames = insertionFrames(Number(button.value));
        index = 0;
        showFrame();
      });
    }
  }
  figure.append(row);
  const subsState = figure.querySelector("[data-pointer-subs]");
  if (subsState) {
    subsState.hidden = false;
    figure.append(subsState);
  }
  figure.append(controls, note);
  let index = 0;

  function showFrame() {
    const { values, marks, start, end, subs, consumed, note: explanation } = frames[index];
    const targetValue = targets?.querySelector('[aria-pressed="true"]').value;
    row.replaceChildren(...values.map((value, position) => {
      const cell = document.createElement("li");
      const pointers = marks.filter(([, target]) => target === position).map(([label]) => label).join(" · ");
      cell.dataset.zone = pointers ? "pointer" : position >= start && position < end ? "active" : "outside";
      let caption = `下标 ${position}`;
      if (consumed) {
        const width = values.length / 2;
        const lane = position < width ? 0 : 1;
        const processed = position % width < consumed[lane];
        if (processed) cell.dataset.zone = "active";
        caption = (lane === 0 ? "开始" : "结束") + (processed ? " ✓" : "");
      }
      if (targets) {
        cell.dataset.zone = position < start ? "small" : position >= end ? "large" : pointers ? "pointer" : "unknown";
        caption = position < start ? `< ${targetValue}` : position >= end ? `≥ ${targetValue}` : "?";
      }
      cell.append(
        pointerElement("span", "pointer-label", pointers ? `${pointers} ↓` : ""),
        pointerElement("strong", "pointer-value", value),
        pointerElement("small", "pointer-index", caption),
      );
      return cell;
    }));
    if (targets) drawBoundaries(row, start, end, values.length);
    previous.disabled = index === 0;
    next.disabled = index === frames.length - 1;
    count.textContent = `${index + 1} / ${frames.length}`;
    if (subsState) {
      const members = subs.map((char) => JSON.stringify(char)).join(", ");
      subsState.firstElementChild.textContent = `subs = ${members ? `{${members}}` : "set()"}`;
    }
    note.textContent = targets ? `[${start}, ${end})　${explanation}` : explanation;
  }

  previous.addEventListener("click", () => { index -= 1; showFrame(); });
  next.addEventListener("click", () => { index += 1; showFrame(); });
  showFrame();
  figure.querySelector("[data-pointer-fallback]").hidden = true;
}
