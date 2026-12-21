for (const figure of document.querySelectorAll("[data-recursive-trace]")) {
  const steps = [...figure.querySelectorAll("li")];
  const controls = document.createElement("div");
  controls.className = "standard-demo-controls";

  const label = document.createElement("label");
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "1";
  slider.max = String(steps.length);
  slider.value = "1";
  const count = document.createElement("span");
  count.className = "standard-demo-value";
  count.setAttribute("aria-hidden", "true");
  label.append("推演步骤", slider, count);
  controls.append(label);
  figure.querySelector("figcaption").after(controls);

  function highlightStep() {
    for (const [index, step] of steps.entries()) {
      if (index + 1 === Number(slider.value)) {
        step.setAttribute("aria-current", "step");
        const stage = step.querySelector("small").textContent;
        const result = step.querySelector("strong").textContent;
        slider.setAttribute("aria-valuetext", `第 ${slider.value} 步，共 ${steps.length} 步，${stage}，${result}`);
      } else {
        step.removeAttribute("aria-current");
      }
    }
    count.textContent = `${slider.value} / ${steps.length}`;
  }

  slider.addEventListener("input", highlightStep);
  highlightStep();
}

const reachabilityFigure = document.getElementById("reachability-slides");
const reachabilityControls = reachabilityFigure.querySelector(".reachability-controls");
const previousReachabilitySlide = reachabilityControls.querySelector("[data-slide-previous]");
const playReachabilitySlides = reachabilityControls.querySelector("[data-slide-play]");
const nextReachabilitySlide = reachabilityControls.querySelector("[data-slide-next]");
const reachabilityCount = reachabilityControls.querySelector(".reachability-count");
const reachabilityTitle = reachabilityFigure.querySelector(".reachability-slide-title");
const [beforeRow, afterRow] = reachabilityFigure.querySelectorAll(".reachability-array");
const reachabilityWire = reachabilityFigure.querySelector(".reachability-wire");
const takeLabel = reachabilityWire.querySelector(".reachability-take");
const skipLabel = reachabilityWire.querySelector(".reachability-skip");
const reachabilityCaption = reachabilityFigure.querySelector("figcaption");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const reachabilitySlides = [];
const exampleStates = [true, true, true, false, false]; // 已处理两枚 1
for (const coin of [2, 4]) {
  for (let amount = exampleStates.length - 1; amount >= coin; amount -= 1) {
    const before = [...exampleStates];
    exampleStates[amount] = before[amount] || before[amount - coin];
    reachabilitySlides.push({ coin, amount, before, after: [...exampleStates] });
  }
}

let reachabilitySlideIndex = 0;
let reachabilityTimer = null;

function renderReachabilitySlide(animate = false) {
  const { coin, amount, before, after } = reachabilitySlides[reachabilitySlideIndex];
  const takeAmount = amount - coin;
  const stateLabel = (reachable) => reachable ? "可达" : "不可达";
  reachabilityTitle.textContent = `处理 ${coin} · 更新 dp[${amount}]`;
  takeLabel.textContent = `取 ${coin}`;
  skipLabel.textContent = `跳过 ${coin}`;
  for (const [i, state] of before.entries()) {
    beforeRow.children[i].classList.toggle("reachability-source", i === amount || i === takeAmount);
    beforeRow.children[i].lastElementChild.textContent = stateLabel(state);
    afterRow.children[i].classList.toggle("reachability-target", i === amount);
    afterRow.children[i].lastElementChild.textContent = stateLabel(after[i]);
  }
  reachabilityFigure.style.setProperty("--take-position", `${10 + takeAmount * 20}%`);
  reachabilityFigure.style.setProperty("--skip-position", `${10 + amount * 20}%`);
  const outcome = before[amount] && after[amount] ? "仍可达" : stateLabel(after[amount]);
  reachabilityCaption.textContent = `旧 dp[${amount}]（${stateLabel(before[amount])}）OR 旧 dp[${takeAmount}]（${stateLabel(before[takeAmount])}） → 新 dp[${amount}]（${outcome}）`;

  previousReachabilitySlide.disabled = reachabilitySlideIndex === 0;
  nextReachabilitySlide.disabled = reachabilitySlideIndex === reachabilitySlides.length - 1;
  reachabilityCount.textContent = `${reachabilitySlideIndex + 1} / ${reachabilitySlides.length}`;
  reachabilityCount.setAttribute("aria-label", `第 ${reachabilitySlideIndex + 1} 帧，共 ${reachabilitySlides.length} 帧`);
  updateReachabilityPlayLabel();

  if (animate && !reducedMotion.matches) {
    reachabilityWire.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
    afterRow.children[amount].animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 280, easing: "ease-out" });
  }
}

function updateReachabilityPlayLabel() {
  if (reachabilityTimer !== null) {
    playReachabilitySlides.textContent = "暂停";
  } else {
    playReachabilitySlides.textContent = nextReachabilitySlide.disabled ? "重播" : "播放";
  }
}

function stopReachabilityPlayback() {
  clearInterval(reachabilityTimer);
  reachabilityTimer = null;
  updateReachabilityPlayLabel();
}

previousReachabilitySlide.addEventListener("click", () => {
  stopReachabilityPlayback();
  reachabilitySlideIndex -= 1;
  renderReachabilitySlide(true);
});
nextReachabilitySlide.addEventListener("click", () => {
  stopReachabilityPlayback();
  reachabilitySlideIndex += 1;
  renderReachabilitySlide(true);
});
playReachabilitySlides.addEventListener("click", () => {
  if (reachabilityTimer !== null) {
    stopReachabilityPlayback();
    return;
  }
  reachabilityTimer = setInterval(() => {
    reachabilitySlideIndex += 1;
    renderReachabilitySlide(true);
    if (nextReachabilitySlide.disabled) {
      stopReachabilityPlayback();
    }
  }, 2300);
  if (nextReachabilitySlide.disabled) {
    reachabilitySlideIndex = 0;
    renderReachabilitySlide(true);
  } else {
    updateReachabilityPlayLabel();
  }
});

renderReachabilitySlide();
reachabilityControls.hidden = false;

for (const figure of document.querySelectorAll("[data-merge-demo]")) {
  const leftCells = [...figure.querySelector("[data-merge-left]").children];
  const rightCells = [...figure.querySelector("[data-merge-right]").children];
  const output = [...figure.querySelector("[data-merge-output]").children];
  const status = figure.querySelector("[data-merge-status]");
  const controls = figure.querySelector(".reachability-controls");
  const previous = controls.querySelector("[data-slide-previous]");
  const next = controls.querySelector("[data-slide-next]");
  const play = controls.querySelector("[data-slide-play]");
  const count = controls.querySelector("[data-merge-count]");
  const left = leftCells.slice(0, -1).map((cell) => Number(cell.textContent));
  const right = rightCells.slice(0, -1).map((cell) => Number(cell.textContent));

  const frames = [{ i: 0, j: 0, result: [], note: status.textContent.trim() }];
  const result = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    const a = left[i];
    const b = right[j];
    const takeLeft = a <= b;
    result.push(takeLeft ? left[i++] : right[j++]);
    const movement = takeLeft ? `取左侧的 ${a}，i 前进一格。` : `取右侧的 ${b}，j 前进一格。`;
    frames.push({ i, j, result: [...result], note: `比较 ${a} 和 ${b}。${movement}` });
  }
  const tail = [...left.slice(i), ...right.slice(j)];
  if (tail.length) {
    const finishedLeft = i === left.length;
    frames.push({
      i: left.length, j: right.length, result: [...result, ...tail],
      note: `${finishedLeft ? "左" : "右"}半区已取完，接上${finishedLeft ? "右" : "左"}半区剩下的 ${tail.join("、")}。`,
    });
  }

  let frameIndex = 0;
  let timer = null;
  function renderFrame(animate = false) {
    const frame = frames[frameIndex];
    const prior = frames[frameIndex - 1];
    for (const [cells, pointer, priorPointer] of [[leftCells, frame.i, prior?.i], [rightCells, frame.j, prior?.j]]) {
      cells.forEach((cell, index) => {
        if (index === pointer) cell.setAttribute("aria-current", "step");
        else cell.removeAttribute("aria-current");
        cell.toggleAttribute("data-merge-consumed", index < pointer);
      });
      if (animate && !reducedMotion.matches && pointer !== priorPointer) {
        cells[pointer].animate([{ transform: "translateY(-3px)" }, { transform: "translateY(0)" }], { duration: 240 });
      }
    }
    output.forEach((cell, index) => {
      const filled = index < frame.result.length;
      const written = filled && index >= (prior?.result.length ?? 0);
      cell.textContent = filled ? String(frame.result[index]) : "—";
      cell.toggleAttribute("data-merge-filled", filled);
      cell.toggleAttribute("data-merge-new", written);
      if (animate && written && !reducedMotion.matches) {
        cell.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 240 });
      }
    });
    status.textContent = frame.note;
    previous.disabled = frameIndex === 0;
    next.disabled = frameIndex === frames.length - 1;
    count.textContent = `${frameIndex + 1} / ${frames.length}`;
    play.textContent = timer !== null ? "暂停" : next.disabled ? "重播" : "播放";
  }

  function pause() {
    clearInterval(timer);
    timer = null;
  }

  previous.addEventListener("click", () => {
    pause();
    frameIndex -= 1;
    renderFrame();
  });
  next.addEventListener("click", () => {
    pause();
    frameIndex += 1;
    renderFrame(true);
  });
  play.addEventListener("click", () => {
    if (timer === null) {
      if (next.disabled) frameIndex = 0;
      timer = setInterval(() => {
        frameIndex += 1;
        if (frameIndex === frames.length - 1) pause();
        renderFrame(true);
      }, 1800);
    } else {
      pause();
    }
    renderFrame();
  });
  renderFrame();
  controls.hidden = false;
}
