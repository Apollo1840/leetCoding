const topicLinks = [...document.querySelectorAll("[data-topic]")];
const lessons = [...document.querySelectorAll("[data-lesson]")];
const topicTocs = [...document.querySelectorAll("[data-topic-toc]")];
const chapterLinks = [...document.querySelectorAll("[data-chapter-link]")];
const badgeBars = [...document.querySelectorAll("[data-chapter-badges]")];

function showTopic() {
  const hash = location.hash.slice(1);
  const target = document.getElementById(hash);
  const activeLesson = target?.closest("[data-lesson]")
    ?? lessons.find((lesson) => lesson.dataset.chapter === hash)
    ?? lessons[0];
  const chapter = activeLesson.dataset.chapter;
  const badgeBar = badgeBars.find((bar) => bar.id === chapter);

  for (const lesson of lessons) {
    lesson.hidden = lesson !== activeLesson;
  }
  for (const bar of badgeBars) {
    bar.hidden = bar !== badgeBar;
  }
  for (const link of chapterLinks) {
    const isActive = link.hash === `#${chapter}`;
    link.classList.toggle("tree-active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  for (const link of topicLinks) {
    if (link.dataset.topic === activeLesson.id) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  const activeSection = target?.closest(".lesson-section");
  for (const toc of topicTocs) {
    toc.hidden = toc.dataset.topicToc !== activeLesson.id;
    for (const link of toc.querySelectorAll("a")) {
      if (!toc.hidden && link.hash === `#${activeSection?.id}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }

  document.title = `${activeLesson.querySelector("h1").textContent} · 观解 · Guanjie`;
  const scrollTarget = target === activeLesson ? badgeBar ?? target : target;
  scrollTarget?.scrollIntoView();
}

window.addEventListener("hashchange", showTopic);
showTopic();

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
