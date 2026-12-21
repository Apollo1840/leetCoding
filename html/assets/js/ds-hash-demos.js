(() => {
  // All demo inputs are lesson examples defined here. The controls only select frames.
  const demos = new Map();
  const register = (name, frames) => demos.set(name, [{ frames }]);
  const frame = (scene, note) => ({ scene, note });
  const show = (value) => typeof value === "number" && value < 0 ? `−${Math.abs(value)}` : String(value);
  const token = (value, tone = "") => `<span class="hash-token ${tone}">${show(value)}</span>`;
  const label = (name) => `<div class="hash-label">${name}</div>`;
  const panel = (name, body) => `<div class="hash-panel">${label(name)}${body}</div>`;
  const panels = (...items) => `<div class="hash-panels">${items.join("")}</div>`;
  const chips = (values, active) => `<div class="hash-entries">${values.length ? values.map((value) =>
    token(value, value === active ? "is-current" : "")).join("") : token("空")}</div>`;
  const flowCard = (name, value, tone = "") => `<div class="hash-flow-card ${tone}">${label(name)}<strong>${show(value)}</strong></div>`;
  const arrow = (name = "") => `<span class="hash-arrow" aria-hidden="true">→${name ? `<small>${name}</small>` : ""}</span>`;
  const flow = (...items) => `<div class="hash-flow">${items.join("")}</div>`;
  const rack = (values, tone = () => "", indices = true) => `<div class="hash-rack" style="--n:${values.length}">
    ${values.map((value, i) => `<span class="hash-cell ${tone(i)}">${indices ? `<small>${i}</small>` : ""}${show(value)}</span>`).join("")}
  </div>`;
  const bracket = (size, start, end, caption, tone = "") => `<div class="hash-window" style="--n:${size}">
    <div class="hash-bracket ${tone}" style="--from:${start + 1};--to:${end + 2}">${caption}</div>
  </div>`;
  const rail = (name, values, tone, ...bands) => `<div class="hash-sequence">${label(name)}${rack(values, tone)}${bands.join("")}</div>`;
  const tally = (values, name, active = []) => panel(name, `<div class="hash-counter-rows">${[...values].map(([key, amount]) => `
    <div class="hash-counter-row ${active.includes(key) ? "is-current" : ""}">
      <b>${show(key)}</b><span class="hash-counter-bar" aria-hidden="true">${amount === 0
        ? '<i class="is-empty"></i>'
        : `<i class="${amount < 0 ? "is-negative" : ""}"></i>`.repeat(Math.abs(amount))}</span>
      <output>${show(amount)}</output>
    </div>`).join("")}</div>`);
  const indexPanel = (name, entries, key) => panel(name, `<div class="hash-entries">${entries.size
    ? [...entries].map(([item, value]) => token(`${item} → ${value}`, item === key ? "is-hit" : "")).join("")
    : token("空")}</div>`);

  const bucketData = [[], [[6, "梨"]], [[7, "苹果"], [12, "桃"]], [], [[9, "橙"]]];
  demos.set("buckets", [7, 12, 17].flatMap((key) => ["Dict", "Set"].map((mode) => {
    const slot = key % bucketData.length;
    const entries = bucketData[slot];
    const found = entries.find(([item]) => item === key);
    const items = bucketData.map((bucket, i) => `<div class="hash-bucket ${slot === i ? "is-current" : ""}">
      <b>槽 ${i}</b><div class="hash-entries">${bucket.length
        ? bucket.map(([item, value], j) => (j ? arrow() : "") +
          token(mode === "Dict" ? `${item} → ${value}` : item, item === key ? "is-hit" : "")).join("")
        : token("空")}</div>
    </div>`).join("");
    const checks = entries.slice(0, found ? entries.indexOf(found) + 1 : entries.length)
      .map(([item]) => `${key} ${item === key ? "=" : "≠"} ${item}`).join("，再查 ");
    return {
      label: `${mode} · ${key}`,
      frames: [frame(flow(flowCard("查询键", key, "is-current"), arrow(), flowCard("路由 key % 5", `${key} % 5 = ${slot}`),
        arrow(), flowCard("只查一个槽", `槽 ${slot}`, found ? "is-hit" : "is-miss"))
        + `<div class="hash-bucket-list">${items}</div>`,
        `${checks}。结果 ${found ? (mode === "Dict" ? `读取「${found[1]}」` : "成员存在") : "键不存在"}。`)]
    };
  })));

  function frequencyFrames(split) {
    const nums = [2, 5, 2, 8, 5];
    const counts = new Map([2, 5, 8].map((value) => [value, 0]));
    return nums.map((value, i) => {
      const before = counts.get(value);
      counts.set(value, before + 1);
      const counter = tally(counts, "Dict · 每格是一份计数", [value]);
      const seen = [...counts].filter(([, count]) => count > 0).map(([key]) => key);
      return frame(rail("输入轨道", nums, (j) => j === i ? "is-current" : j < i ? "is-past" : "")
        + flow(flowCard("当前元素", value, "is-current"), arrow("更新"), flowCard("计数变化", `${before} → ${before + 1}`, "is-hit"))
        + (split ? panels(panel("Set · 每个值只保留一张卡", chips(seen, value)), counter) : counter),
        `读到 ${value}。Dict 的计数由 ${before} 变成 ${before + 1}。${split ? (before ? "Set 里已有同一张卡，成员数不变。" : "Set 第一次收下这张卡。") : ""}`);
    });
  }
  register("compare", frequencyFrames(true));
  register("frequency", frequencyFrames(false));

  {
    const route = [3, 2, 0, -4];
    const path = [0, 1, 2, 3, 1];
    const seen = new Set();
    register("cycle", path.map((index) => {
      const repeat = seen.has(index);
      const nodes = route.map((value, j) => flowCard(`节点 ${"ABCD"[j]}`, value,
        index === j ? (repeat ? "is-miss" : "is-current") : seen.has(j) ? "is-hit" : "")).join(arrow("next"));
      const loop = `<div class="hash-return ${repeat ? "is-current" : ""}"><span>↑</span> <b>D 的 next 指回 B</b></div>`;
      const name = "ABCD"[index];
      const before = [...seen].map((j) => "ABCD"[j]);
      seen.add(index);
      return frame(`<div class="hash-loop">${nodes}${loop}</div>`
        + panels(panel("检查前 · visited", chips(before, name)),
          flowCard(repeat ? "命中旧节点" : "写入节点身份", repeat ? "有环" : name, repeat ? "is-miss" : "is-hit")),
        repeat ? "D 的 next 指回节点 B。B 已经在 visited 中，路径开始重复。"
          : `节点 ${name} 首次被访问。记住节点身份，再沿 next 前进。`);
    }));
  }

  demos.set("happy", [19, 2].map((start) => {
    const route = [];
    let current = start;
    while (!route.includes(current) && current !== 1) {
      route.push(current);
      current = [...String(current)].reduce((sum, digit) => sum + Number(digit) ** 2, 0);
    }
    route.push(current);
    return {
      label: `n = ${start}`,
      frames: route.map((value, i) => {
        const history = route.slice(0, i);
        const repeat = history.includes(value);
        const expression = [...String(value)].map((digit) => `${digit}²`).join(" + ");
        const report = value === 1 ? "抵达 1" : repeat ? `回到 ${value}` : `${expression} = ${route[i + 1]}`;
        return frame(`<div class="hash-scroll"><div class="hash-happy-rail">${rail("平方和轨道", route.map((n, j) => j <= i ? n : "…"), (j) =>
          j === i ? (repeat ? "is-miss" : "is-current") : history[j] === value ? "is-hit" : "")}</div></div>`
          + panels(panel("检查前 · 已见状态", chips(history, value)), flowCard("本帧结果", report, repeat ? "is-miss" : "is-hit")),
          value === 1 ? "抵达 1，返回 True。" : repeat ? `状态 ${value} 重复出现，后面的转换会循环，返回 False。` : `第一次遇到 ${value}，将它写入集合，再计算 ${report}。`);
      })
    };
  }));

  {
    const moves = [[0, 0, 5], [0, 4, 3], [1, 1, 5]];
    const seen = new Set();
    register("sudoku", moves.map(([row, col, digit], step) => {
      const box = Math.floor(row / 3) * 3 + Math.floor(col / 3);
      const rules = [[`行 ${row}`, `r:${row}:${digit}`], [`列 ${col}`, `c:${col}:${digit}`], [`九宫格 ${box}`, `b:${box}:${digit}`]];
      const stamps = rules.map(([name, key]) => flowCard(name, seen.has(key) ? `${digit} 已存在` : `${digit} 首次出现`, seen.has(key) ? "is-miss" : "is-hit"));
      const duplicate = rules.find(([, key]) => seen.has(key));
      if (!duplicate) rules.forEach(([, key]) => seen.add(key));
      const board = Array.from({ length: 81 }, (_, i) => {
        const r = Math.floor(i / 9);
        const c = i % 9;
        const entry = moves.slice(0, step + 1).find(([a, b]) => a === r && b === c);
        const zone = r === row || c === col || Math.floor(r / 3) * 3 + Math.floor(c / 3) === box;
        const tone = r === row && c === col ? "is-current" : entry ? "is-hit" : zone ? "is-zone" : "";
        return `<span class="${tone}">${entry?.[2] ?? ""}</span>`;
      }).join("");
      return frame(`<div class="hash-sudoku" aria-hidden="true">${board}</div>` + panels(...stamps),
        `检查第 ${row} 行第 ${col} 列的 ${digit}。${duplicate ? `${duplicate[0]}盖过相同的章，冲突。` : "三枚章都未出现，写入已见集合。"}`);
    }));
  }

  {
    const nums = [100, 4, 200, 1, 3, 2, 2];
    const values = new Set(nums);
    const track = [0, 1, 2, 3, 4, 5];
    const frames = [];
    let best = 0;
    for (const start of values) {
      const exists = values.has(start - 1);
      const foundTrack = (i) => values.has(track[i]) ? "is-hit" : "is-gap";
      frames.push(frame(rail("原输入 · 去重后检查候选", nums, (i) => nums[i] === start ? "is-current" : "")
        + flow(flowCard("候选", start, "is-current"), arrow("先向左查"), flowCard("查 start − 1", start - 1, exists ? "is-hit" : "is-miss"),
          arrow(), flowCard("决策", exists ? "有前驱，跳过" : "无前驱，可扩展", exists ? "" : "is-hit"))
        + rail("放大 0–5 · 实心格在集合中", track, foundTrack),
        exists ? `${start - 1} 已存在，${start} 位于一段连续序列的内部。当前最长 ${best}。`
          : `${start - 1} 不存在，从 ${start} 发起扩展。当前最长 ${best}。`));
      if (exists) continue;
      let end = start;
      while (values.has(end + 1)) {
        end += 1;
        frames.push(frame(rail("从起点依次查找后继", track, (i) => track[i] === end ? "is-current" : foundTrack(i),
          bracket(track.length, track.indexOf(start), track.indexOf(end), `长 ${end - start + 1}`, "is-hit")),
          `${end} 在集合中，把轨道延长一格。`));
      }
      best = Math.max(best, end - start + 1);
      const segment = start === 1 ? track : [start - 1, start, end + 1];
      frames.push(frame(rail("右侧的虚线格使扩展停止", segment, (i) =>
        segment[i] === end + 1 ? "is-miss" : values.has(segment[i]) ? "is-hit" : "is-gap",
        bracket(segment.length, segment.indexOf(start), segment.indexOf(end), `长 ${end - start + 1}`, "is-hit"))
        + flowCard("目前最长", best, "is-hit"),
        `${end + 1} 不存在，${start} 开始的连续段长 ${end - start + 1}，当前最长为 ${best}。`));
    }
    frames.push(frame(rail("最后保留的连续段", track, (i) => values.has(track[i]) ? "is-hit" : "is-gap",
      bracket(track.length, 1, 4, "1–4 · 长度 4", "is-best")), "所有候选处理完毕，最长连续序列为 1、2、3、4，长度为 4。"));
    register("consecutive", frames);
  }

  {
    const incoming = [2, 2, 2, 3];
    const stock = new Map([[1, 2], [2, 2], [3, 0]]);
    const result = [];
    register("intersection", incoming.map((value, i) => {
      const before = stock.get(value);
      if (before) {
        stock.set(value, before - 1);
        result.push(value);
      }
      return frame(rail("第二个数组 · 发货请求", incoming, (j) => j === i ? "is-current" : j < i ? "is-past" : "")
        + flow(flowCard("请求", value, "is-current"), arrow("扣库存"), flowCard("数量变化", `${before} → ${stock.get(value)}`, before ? "is-hit" : "is-miss"))
        + panels(tally(stock, "第一个数组 · 剩余库存", [value]), panel("已配出的交集", chips(result))),
        before ? `库存中有 ${value}，取出一份送到结果。` : `${value} 的库存为 0，这次请求跳过。`);
    }));
  }

  {
    const order = ["c", "b", "a", "其他"];
    const stock = new Map([["a", 1], ["b", 2], ["c", 2], ["f", 1]]);
    let output = "";
    register("custom-sort", order.map((key, i) => {
      const char = key === "其他" ? "f" : key;
      const items = char.repeat(stock.get(char));
      output += items;
      stock.set(char, 0);
      return frame(rail('出库顺序 · "cba"', order, (j) => j === i ? "is-current" : j < i ? "is-past" : "")
        + flow(flowCard("当前键", key, "is-current"), arrow("整批搬出"), flowCard("这批字符", items, "is-hit"))
        + panels(tally(stock, '输入 "baccbf" · 剩余频次', [char]), panel("输出传送带", chips([...output]))),
        `整批移出 "${items}"，输出现在是 "${output}"。`);
    }));
  }

  {
    const trust = [[1, 3], [2, 3], [4, 3], [1, 2]];
    const degree = new Map([1, 2, 3, 4].map((person) => [person, 0]));
    register("judge", trust.map(([a, b], i) => {
      degree.set(a, degree.get(a) - 1);
      degree.set(b, degree.get(b) + 1);
      return frame(rail("信任关系 · 箭头方向是信任对象", trust.map(([from, to]) => `${from}→${to}`),
        (j) => j === i ? "is-current" : j < i ? "is-hit" : "")
        + `<div class="hash-graph">${flowCard("送出信任 · −1", `居民 ${a}`, "is-miss")}
          <span class="hash-edge is-current">信任 →</span>${flowCard("收到信任 · +1", `居民 ${b}`, "is-hit")}</div>`
        + tally(degree, "净入度 · 收到 − 送出", [a, b]),
        `处理 ${a} → ${b} 后，两端净入度分别为 ${degree.get(a)} 和 ${degree.get(b)}。${i === trust.length - 1 ? "只有居民 3 达到 3，是镇法官。" : ""}`);
    }));
  }

  {
    const input = [[1, 2], [2, 1], [1, 3], [1, 2]];
    const groups = new Map();
    let total = 0;
    register("pairs", input.map(([a, b], i) => {
      const key = `${Math.min(a, b)}|${Math.max(a, b)}`;
      const history = groups.get(key) ?? [];
      const additions = history.length;
      total += additions;
      const incoming = `#${i} ${a}|${b}`;
      groups.set(key, [...history, incoming]);
      return frame(rail("骨牌入场", input.map((pair) => pair.join("|")), (j) => j === i ? "is-current" : j < i ? "is-past" : "")
        + flow(flowCard("当前骨牌", incoming, "is-current"), arrow("统一方向"), flowCard("频次键", key, "is-hit"))
        + panels(panel("连到此前每张同键骨牌", chips(history.map((value) => `#${i} ↔ ${value}`))),
          flowCard("累计配对数", total, "is-hit")),
        `键 ${key} 此前出现 ${additions} 次，新骨牌形成 ${additions} 对，累计 ${total} 对。`);
    }));
  }

  {
    const values = [2, 7, 11, 15];
    const index = new Map();
    const frames = [];
    for (const [i, value] of values.entries()) {
      const need = 9 - value;
      const hit = index.get(need);
      frames.push(frame(rail("目标 9 · 输入下标", values, (j) => j === i ? "is-current" : j === hit ? "is-hit" : j < i ? "is-past" : "",
        ...(hit === undefined ? [] : [bracket(values.length, hit, i, "配成 9", "is-hit")]))
        + flow(flowCard("当前值", value, "is-current"), arrow("目标减当前值"), flowCard("查找补数", need, hit === undefined ? "is-miss" : "is-hit"))
        + indexPanel("查找前 · 已扫描的值 → 下标", index, need),
        hit === undefined ? `历史中没有 ${need}，把 ${value} → ${i} 写入 Locator。`
          : `读到 ${need} → ${hit}。下标 ${hit} 和 ${i} 对应元素的和为 9。`));
      if (hit !== undefined) break;
      index.set(value, i);
    }
    register("two-sum", frames);
  }

  {
    const left = "eat";
    const right = "tea";
    const balance = new Map([...left].sort().map((char) => [char, 0]));
    register("anagram", [...left].map((char, i) => {
      const other = right[i];
      balance.set(char, balance.get(char) + 1);
      balance.set(other, balance.get(other) - 1);
      return frame(panels(rail('第一串 · +1', [...left], (j) => j === i ? "is-current" : j < i ? "is-past" : ""),
        rail('第二串 · −1', [...right], (j) => j === i ? "is-current" : j < i ? "is-past" : ""))
        + flow(flowCard("加入", `+${char}`, "is-hit"), arrow("记账"), flowCard("抵扣", `−${other}`, "is-current"))
        + tally(balance, "每个字母剩余的正负筹码", [char, other]),
        `给 ${char} 加一，给 ${other} 减一。${i === left.length - 1 ? "所有余额为 0，是异位词。" : ""}`);
    }));
  }

  {
    const words = ["eat", "tea", "tan", "ate", "nat", "bat"];
    const groups = new Map();
    register("group", words.map((word, i) => {
      const counts = new Map();
      for (const char of [...word].sort()) counts.set(char, (counts.get(char) ?? 0) + 1);
      const signature = [...counts].map(([char, count]) => `${char}${count}`).join(" · ");
      const group = groups.get(signature) ?? [];
      group.push(word);
      groups.set(signature, group);
      return frame(rail("待分拣的单词", words, (j) => j === i ? "is-current" : j < i ? "is-past" : "")
        + flow(flowCard("送入", word, "is-current"), arrow("压成频次签名"), flowCard("省略频次为 0 的字符", signature, "is-hit"))
        + panels(...[...groups].map(([key, items]) => `<div class="hash-panel ${key === signature ? "is-current" : ""}">${label(key)}${chips(items, word)}</div>`)),
        `"${word}" 的签名是 ${signature}。${group.length > 1 ? "已有同签名的同伴，加入同一组。" : "开一个新分组。"}`);
    }));
  }

  function windowScene(input, left, right, title, tone, changed = [], best) {
    const size = input.length;
    const bands = [];
    if (left <= right) bands.push(bracket(size, left, right, `L ${left} · ${title} · R ${right}`, tone));
    if (best) bands.push(bracket(size, best[0], best[1], `目前最优 · ${input.slice(best[0], best[1] + 1)}`, "is-best"));
    return rail("字符串 · 格子上方是下标", [...input], (j) => changed.includes(j) ? "is-current"
      : j >= left && j <= right ? (tone === "is-hit" ? "is-hit" : "is-range") : j < left ? "is-past" : "", ...bands);
  }

  function windowDemo(input, pattern, fixed) {
    const target = new Map();
    for (const char of pattern) target.set(char, (target.get(char) ?? 0) + 1);
    const need = new Map(target);
    const frames = [];
    const result = [];
    let left = 0;
    let matched = 0;
    let best;
    const shift = (char, change) => {
      if (!need.has(char)) return;
      const before = need.get(char);
      const after = before + change;
      need.set(char, after);
      matched += Number(after <= 0) - Number(before <= 0);
    };
    const render = (right, operation, changed, valid, note) => {
      const status = `达标 ${matched}/${target.size} 种`;
      frames.push(frame(windowScene(input, left, right, status, valid ? "is-hit" : "", changed, best)
        + flow(flowCard("本帧操作", operation, "is-current"),
          arrow("检查需求"), flowCard("窗口判定", valid ? "满足条件" : "未满足", valid ? "is-hit" : "is-miss"))
        + panels(tally(need, `模式 "${pattern}" · 缺额（负数是富余）`, changed.map((i) => input[i])),
          fixed ? panel("已匹配窗口的起点", chips(result)) : flowCard("当前最短", best ? input.slice(best[0], best[1] + 1) : "尚无", best ? "is-hit" : "")),
        note));
    };
    for (let right = 0; right < input.length; right += 1) {
      const enter = input[right];
      shift(enter, -1);
      if (fixed) {
        const changed = [right];
        let operation = `+${enter}`;
        if (right - left + 1 > pattern.length) {
          const exit = input[left];
          shift(exit, 1);
          changed.push(left);
          left += 1;
          operation += `  −${exit}`;
        }
        const valid = matched === target.size && right - left + 1 === pattern.length;
        if (valid) result.push(left);
        render(right, operation, changed, valid, valid ? `完整窗口的频次一致，记录起点 ${left}。` : "窗口还未满，或有字符未达标，继续移动。");
        continue;
      }
      const valid = matched === target.size;
      if (valid && (!best || right - left < best[1] - best[0])) best = [left, right];
      render(right, `右端纳入 ${enter}`, [right], valid, valid ? "窗口已覆盖模式，尝试从左缩短。" : "还有需求未满足，继续扩张右端。");
      while (matched === target.size) {
        const old = left;
        const exit = input[left];
        shift(exit, 1);
        left += 1;
        const stillValid = matched === target.size;
        if (stillValid && right - left < best[1] - best[0]) best = [left, right];
        render(right, `左端移出 ${exit}`, [old], stillValid,
          stillValid ? "去掉左端后仍合法，记录更短窗口并继续收缩。" : "去掉左端后失去一种达标字符，停止收缩。");
      }
    }
    return frames;
  }

  register("fixed", windowDemo("cbaebabacd", "abc", true));
  demos.set("minimum", [
    { label: "覆盖 ABC", frames: windowDemo("ADOBECODEBANC", "ABC", false) },
    { label: "覆盖 AABC", frames: windowDemo("AXBAAC", "AABC", false) }
  ]);

  {
    const input = "abcba";
    const locator = new Map();
    let left = 0;
    let best;
    register("unique", [...input].map((char, right) => {
      const old = locator.get(char);
      const before = left;
      if (old !== undefined) left = Math.max(left, old + 1);
      const jump = left > before;
      if (!best || right - left > best[1] - best[0]) best = [left, right];

      const pointers = `<div class="hash-rack hash-locator-pointers" style="--n:${input.length}">
        <span class="hash-locator-left" style="grid-column:${before + 1}">当前 l<span aria-hidden="true">↓</span></span>
        ${old === undefined ? "" : `<span class="hash-locator-old" style="grid-column:${old + 1}">旧位置<span aria-hidden="true">↓</span></span>`}
      </div>`;
      const tape = `<div class="hash-sequence">${label(`正读 s[${right}] = ${char}`)}${pointers}
        ${rack([...input], (i) => i === right ? "is-current" : i === old ? "is-miss"
          : i >= left && i < right ? "is-hit" : i < left ? "is-past" : "")}
        ${bracket(input.length, left, right, `更新后 · l = ${left}`, "is-hit")}
        ${bracket(input.length, best[0], best[1], `目前最长 · ${input.slice(best[0], best[1] + 1)}`, "is-best")}
      </div>`;
      const decision = old === undefined ? `首次出现，保留 l = ${left}` : `max(${before}, ${old} + 1) = ${left}`;
      const step = tape + panels(indexPanel("查找时的 locator · 字符 → 上次下标", locator, char),
        flowCard(jump ? "左端跳跃" : "左端留在原位", decision, "is-hit"));
      locator.set(char, right);
      const explanation = jump ? `旧 ${char} 在窗内，l 从 ${before} 跳到 ${old} + 1 = ${left}。`
        : old === undefined ? `首次读到 ${char}，l 保持 ${left}。`
          : `旧 ${char} 在窗外，${old} + 1 小于当前 l，保留 l = ${left}。`;
      return frame(step, `${explanation} 接着写入 locator["${char}"] = ${right}。`);
    }));
  }

  function prefixPlot(prefix, right, hits) {
    const levels = [...new Set(prefix.slice(0, right + 1))].sort((a, b) => b - a);
    const columns = prefix.length;
    return `<div class="hash-prefix-plot">${label("前缀和高度 · 边界编号在圆点上")}
      ${levels.map((level) => {
        const related = hits.length && level === prefix[hits[0]] && level === prefix[right];
        const wire = related ? `<span class="hash-prefix-wire" style="grid-column:${hits[0] + 1}/${right + 2}" aria-hidden="true"></span>` : "";
        return `<div class="hash-prefix-level"><b>${show(level)}</b><div class="hash-rack" style="--n:${columns}">
          ${wire}
          ${prefix.map((value, i) => {
            const exists = i <= right && value === level;
            const tone = !exists ? "is-gap" : i === right ? "is-current" : hits.includes(i) ? "is-hit" : "is-past";
            return `<span class="hash-cell ${tone}" style="grid-column:${i + 1}" ${exists ? "" : 'aria-hidden="true"'}>${exists ? i : ""}</span>`;
          }).join("")}</div></div>`;
      }).join("")}</div>`;
  }

  function prefixSums(nums) {
    const prefix = [0];
    for (const num of nums) prefix.push(prefix.at(-1) + num);
    return prefix;
  }

  function prefixMap(nums, prefix, r, hits, phase) {
    // The first column holds the empty prefix. Each number sits above its running sum.
    const columns = nums.length + 1;
    const center = (index) => (index + 0.5) * 1000 / columns;
    const input = nums.map((num, i) => {
      const tone = i === r - 1 ? "is-current" : i < r ? "is-past" : "is-gap";
      return `<span class="hash-cell ${tone}" style="grid-column:${i + 2}">${show(num)}</span>`;
    });
    const sums = prefix.map((sum, i) => {
      const match = hits.indexOf(i);
      const tone = phase === "add" && i === r - 1 ? "is-range"
        : i === r ? "is-current" : i > r ? "is-gap" : "is-past";
      return `<span class="hash-cell ${tone}" data-match="${match}" style="grid-column:${i + 1}">
        ${i <= r ? show(sum) : "·"}</span>`;
    });
    const origin = center(r);
    const addition = phase === "add" ? `<div class="hash-addition" style="--previous:${center(r - 1) / 10}%;--current:${origin / 10}%">
      <i class="hash-add-previous"></i><i class="hash-add-number"></i>
      <b>+</b><i class="hash-add-result"></i>
    </div>` : "";
    const arrows = hits.map((left, index) => {
      const target = center(left);
      return `<div class="hash-link-arc" data-match="${index}" style="--target:${target / 10}%">
        <svg viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M ${origin} 0 C ${origin} 32 ${target} 28 ${target} 80" pathLength="1" vector-effect="non-scaling-stroke"/>
        </svg>
      </div>`;
    });
    const intervals = hits.map((left, index) => {
      const cells = nums.slice(left, r).map((num, offset) =>
        `<span class="hash-cell" style="grid-column:${left + offset + 2}">${show(num)}</span>`);
      return `<div class="hash-map-row hash-map-range" data-match="${index}">
        <b>第 ${index + 1} 段</b><div>${cells.join("")}</div></div>`;
    });
    return `<div class="hash-match-map" style="--columns:${columns}">
      <div class="hash-map-row"><b>原数组</b><div>${input.join("")}</div></div>
      <div class="hash-map-row"><span></span><div class="hash-map-arrows" aria-hidden="true">${addition}${arrows.join("")}</div></div>
      <div class="hash-map-row"><b>前缀和</b><div>${sums.join("")}</div></div>
      ${intervals.length ? `<div class="hash-map-caption">每条箭头对应一段 · 每段和为 ${show(prefix[r] - prefix[hits[0]])}</div>${intervals.join("")}` : ""}
    </div>`;
  }

  function countingFrames(nums, k) {
    const prefix = prefixSums(nums);
    const counter = new Map([[0, 1]]);
    const frames = [];
    let count = 0;
    function record(r, phase, action, hits, note) {
      const current = prefix[r];
      const key = phase === "query" ? current - k : phase === "save" ? current : null;
      const scene = `<div class="hash-count-action"><b>${action}</b><strong>累计 ${count} 段</strong></div>`
        + prefixMap(nums, prefix, r, hits, phase)
        + indexPanel("Counter · 前缀和 → 出现次数", counter, key);
      frames.push({ scene, note, phase });
    }

    record(0, "initial", `目标和 ${k} · 初始累计和 0`, [],
      "读入第一个数之前，累计和 0 已经出现了一次。");
    for (let r = 1; r <= nums.length; r += 1) {
      const current = prefix[r];
      const num = nums[r - 1];
      const need = current - k;
      const matches = counter.get(need) ?? 0;
      record(r, "add", `累加 · ${show(prefix[r - 1])} ${num < 0 ? "−" : "+"} ${Math.abs(num)} = ${show(current)}`, [],
        `把上一次的前缀和 ${show(prefix[r - 1])} 与当前数 ${show(num)} 相加，得到新的前缀和 ${show(current)}。`);

      // The dictionary supplies the count. The drawing also needs each matching boundary.
      const hits = [];
      for (let l = 0; l < r; l += 1) {
        if (prefix[l] === need) hits.push(l);
      }
      count += matches;
      record(r, "query", `查表 · ${show(current)} − ${k} = ${show(need)}`, hits, matches
        ? `前缀和 ${show(need)} 出现过 ${matches} 次。每次都能留下和为 ${k} 的一段，所以答案从 ${count - matches} 增至 ${count}。`
        : `前缀和 ${show(need)} 还没出现过，这一轮新增 0 段。`);

      const before = counter.get(current) ?? 0;
      counter.set(current, before + 1);
      record(r, "save", `登记前缀和 ${show(current)} · ${before} 次 → ${before + 1} 次`, hits,
        r === nums.length ? `扫描结束，共找到 ${count} 个和为 ${k} 的非空子数组。`
          : k === 0 ? "查完再登记这次出现的 0，就能避免把当前前缀与自己配对。"
            : `这次出现的 ${show(current)} 已记入频次表，下一轮查询时就能用到。`);
    }
    return frames;
  }
  demos.set("prefix-count", [
    { label: "例题 · k = 3", frames: countingFrames([2, 1, -1, 3], 3) },
    { label: "全零 · k = 0", frames: countingFrames([0, 0, 0], 0) }
  ]);

  function balanceFrames(nums) {
    const prefix = prefixSums(nums.map((bit) => bit === 0 ? -1 : 1));
    const history = new Map([[0, 0]]);
    let result = 0;
    const frames = [];
    for (let right = 1; right < prefix.length; right += 1) {
      const current = prefix[right];
      const left = history.get(current);
      const found = left !== undefined;
      if (found) result = Math.max(result, right - left);
      const state = rail("原输入 · 0 按 −1 计，1 按 +1 计", nums,
        (i) => i === right - 1 ? "is-current" : i >= left && i < right ? "is-hit" : "",
        found ? bracket(nums.length, left, right - 1, `[${left}, ${right}) · 长 ${right - left}`, "is-hit") : "")
        + prefixPlot(prefix, right, found ? [left] : [])
        + flow(flowCard(`当前 P[${right}]`, current, "is-current"),
          arrow("查同高度"), flowCard("查找键", current, found ? "is-hit" : "is-miss"),
          arrow(), flowCard("最长长度", result, "is-hit"))
        + indexPanel("查询前 · 和 → 最早边界", history, current);
      frames.push(frame(state, found
        ? `前缀和 ${current} 最早在边界 ${left} 出现，固定右端时这个区间最长。`
        : `没有和为 ${current} 的历史前缀。这一步不产生新区间。`));
      if (!found) history.set(current, right);
    }
    return frames;
  }
  register("prefix-first", balanceFrames([0, 1, 0, 1, 1, 0]));

  {
    const nums = [1, 2, 1, 2, 2, 1];
    const entries = new Map();
    const frames = nums.map((number, i) => {
      const points = entries.get(number) ?? [];
      points.push(i);
      entries.set(number, points);
      const sorted = [...entries].sort(([a], [b]) => a - b);
      const degree = Math.max(...sorted.map(([, locations]) => locations.length));
      const candidateLengths = sorted.filter(([, locations]) => locations.length === degree)
        .map(([, locations]) => locations.at(-1) - locations[0] + 1);
      const best = Math.min(...candidateLengths);
      const tapes = sorted.map(([value, locations]) => rail(`数字 ${value} · 频次 ${locations.length}`,
        nums.map((n, j) => locations.includes(j) ? n : "·"), (j) => locations.includes(j) ? "is-hit" : "is-gap",
        bracket(nums.length, locations[0], locations.at(-1), `跨度 ${locations.at(-1) - locations[0] + 1}`,
          locations.length === degree && locations.at(-1) - locations[0] + 1 === best ? "is-best" : "")));
      return frame(rail("原输入 · 读取一个值就把它钉到对应尺子上", nums, (j) => i === j ? "is-current" : j < i ? "is-past" : "")
        + tapes.join("") + flow(flowCard("当前度", degree), arrow("只比较达标的尺"), flowCard("最短跨度", best, "is-hit")),
        `数字 ${number} 的首次出现是 ${points[0]}，末次出现更新为 ${i}。${i === nums.length - 1 ? "1 和 2 同为最高频，2 的区间更短，答案是 4。" : ""}`);
    });
    register("degree", frames);
  }

  function mount(figure, cases, id) {
    const multiple = cases.length > 1;
    const canStep = cases.some(({ frames }) => frames.length > 1);
    figure.insertAdjacentHTML("beforeend", `
      ${multiple ? `<div class="hash-picker" role="group" aria-label="选择演示输入">
        ${cases.map(({ label }, i) => `<button type="button" data-case="${i}">${label}</button>`).join("")}</div>` : ""}
      <div class="hash-stage"></div>
      <p class="hash-feedback" aria-live="polite" aria-atomic="true"></p>
      ${canStep ? `<div class="hash-actions">
        <button type="button" data-prev>上一步</button>
        <button type="button" data-play>播放</button>
        <button type="button" data-next class="hash-forward">下一步</button>
        <input type="range" min="1" step="1" aria-label="演示进度">
        <output aria-hidden="true"></output>
      </div>` : ""}`);
    const scene = figure.querySelector(".hash-stage");
    const feedback = figure.querySelector(".hash-feedback");
    const switches = [...figure.querySelectorAll("[data-case]")];
    const actions = figure.querySelector(".hash-actions");
    const previous = actions?.querySelector("[data-prev]");
    const next = actions?.querySelector("[data-next]");
    const play = actions?.querySelector("[data-play]");
    const scrubber = actions?.querySelector("input");
    const count = actions?.querySelector("output");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const slidesWindow = ["fixed", "minimum", "unique"].includes(id);
    let selected = id === "buckets" ? 2 : 0;
    let step = 0;
    let timer;

    function render(animate = false) {
      const { frames } = cases[selected];
      const { scene: body, note, phase } = frames[step];
      const moveWindow = animate && slidesWindow && !reducedMotion.matches;
      const start = moveWindow ? scene.querySelector(".hash-bracket")?.getBoundingClientRect() : null;
      for (const [i, control] of switches.entries()) {
        control.setAttribute("aria-pressed", String(selected === i));
      }
      const flash = animate && !moveWindow && (id !== "prefix-count" || phase === "query");
      scene.innerHTML = `<div class="hash-stage-content ${flash ? "hash-flash" : ""}">${body}</div>`;
      if (start?.width) {
        const marker = scene.querySelector(".hash-bracket");
        const end = marker?.getBoundingClientRect();
        if (end?.width) {
          marker.animate([
            { transform: `translateX(${start.left - end.left}px) scaleX(${start.width / end.width})` },
            { transform: "translateX(0) scaleX(1)" }
          ], { duration: 320, easing: "ease-out" });
        }
      }
      feedback.textContent = note;
      if (!actions) return;
      previous.disabled = step === 0;
      next.disabled = step === frames.length - 1;
      play.textContent = timer ? "暂停" : next.disabled ? "重播" : "播放";
      scrubber.max = String(frames.length);
      scrubber.value = String(step + 1);
      scrubber.setAttribute("aria-valuetext", `第 ${step + 1} 步，共 ${frames.length} 步`);
      count.textContent = `${step + 1} / ${frames.length}`;
    }

    function stop() {
      if (!timer) return;
      clearInterval(timer);
      timer = undefined;
      play.textContent = next.disabled ? "重播" : "播放";
    }

    function move(to) {
      stop();
      step = to;
      render(true);
    }

    if (id === "prefix-count") {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.textContent = "看最后一次查询";
      jump.addEventListener("click", () => {
        const phases = cases[selected].frames.map((item) => item.phase);
        move(phases.lastIndexOf("query"));
      });
      figure.querySelector(".hash-picker").append(jump);
    }

    for (const button of switches) {
      button.addEventListener("click", () => {
        selected = Number(button.dataset.case);
        move(0);
      });
    }
    previous?.addEventListener("click", () => move(step - 1));
    next?.addEventListener("click", () => move(step + 1));
    scrubber?.addEventListener("input", () => move(Number(scrubber.value) - 1));
    play?.addEventListener("click", () => {
      if (timer) {
        stop();
        return;
      }
      if (next.disabled) step = 0;
      timer = setInterval(() => {
        step += 1;
        render(true);
        if (next.disabled) stop();
      }, id === "prefix-count" ? 3000 : 1550);
      render();
    });
    window.addEventListener("hashchange", stop);
    render();
  }

  for (const figure of document.querySelectorAll("[data-hash-demo]")) {
    const id = figure.dataset.hashDemo;
    mount(figure, demos.get(id), id);
  }
})();
