const topicLinks = [...document.querySelectorAll("[data-topic]")];
const lessons = [...document.querySelectorAll("[data-lesson]")];
const topicToc = document.getElementById("coins-toc");
const tocLinks = [...topicToc.querySelectorAll("a")];
const badgeBar = document.querySelector(".badges");

function showTopic() {
  const hash = location.hash.slice(1);
  const target = document.getElementById(hash);
  const activeLesson = target?.closest("[data-lesson]") ?? lessons[0];

  for (const lesson of lessons) {
    lesson.hidden = lesson !== activeLesson;
  }
  for (const link of topicLinks) {
    if (link.dataset.topic === activeLesson.id) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  for (const link of tocLinks) {
    if (link.hash === location.hash) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  topicToc.hidden = activeLesson !== lessons[0];
  document.title = `${activeLesson.querySelector("h1").textContent} · 观解 · Guanjie`;
  const scrollTarget = target === activeLesson ? badgeBar : target;
  scrollTarget?.scrollIntoView();
}

window.addEventListener("hashchange", showTopic);
showTopic();

const demo = document.getElementById("coin-demo");
const targetValue = document.getElementById("target-value");
const result = document.getElementById("coin-result");
const amountsRow = document.getElementById("coin-amounts");
const statesRow = document.getElementById("coin-states");
const coins = [1, 2];

function calculateStates(mode, target) {
  const amounts = Array.from({ length: target + 1 }, (_, amount) => amount);
  if (mode === "minimum") {
    const states = [0, ...Array(target).fill(Infinity)];
    for (const amount of amounts.slice(1)) {
      for (const coin of coins) {
        if (coin <= amount) states[amount] = Math.min(states[amount], states[amount - coin] + 1);
      }
    }
    return states;
  }

  if (mode === "finite") {
    const states = [true, ...Array(target).fill(false)];
    for (const coin of coins) {
      for (let amount = target; amount >= coin; amount -= 1) {
        states[amount] = states[amount] || states[amount - coin];
      }
    }
    return states;
  }

  const states = [1, ...Array(target).fill(0)];
  if (mode === "combination") {
    for (const coin of coins) {
      for (let amount = coin; amount <= target; amount += 1) {
        states[amount] += states[amount - coin];
      }
    }
  } else {
    for (const amount of amounts.slice(1)) {
      for (const coin of coins) {
        if (coin <= amount) states[amount] += states[amount - coin];
      }
    }
  }
  return states;
}

function renderDemo() {
  const mode = demo.elements.namedItem("mode").value;
  const target = Number(demo.elements.namedItem("target").value);
  const states = calculateStates(mode, target);
  const state = states[target];
  const descriptions = {
    minimum: state === Infinity ? `无法凑出 ${target}。` : `凑出 ${target} 最少需要 ${state} 枚硬币。`,
    combination: `凑出 ${target} 有 ${state} 种组合。`,
    sequence: `凑出 ${target} 有 ${state} 种有序序列。`,
    finite: state ? `手上的硬币可以凑出 ${target}。` : `手上的硬币无法凑出 ${target}。`,
  };

  targetValue.value = target;
  result.textContent = descriptions[mode];
  amountsRow.replaceChildren(amountsRow.firstElementChild);
  statesRow.replaceChildren(statesRow.firstElementChild);
  for (const [amount, value] of states.entries()) {
    const heading = document.createElement("th");
    heading.scope = "col";
    heading.textContent = amount;
    const cell = document.createElement("td");
    if (mode === "finite") {
      cell.textContent = value ? "可达" : "不可达";
    } else {
      cell.textContent = value === Infinity ? "∞" : value;
    }
    if (amount === target) {
      heading.className = cell.className = "target-cell";
    }
    amountsRow.append(heading);
    statesRow.append(cell);
  }
}

demo.addEventListener("input", renderDemo);
renderDemo();
