"use strict";

for (const figure of document.querySelectorAll("[data-structure-flow]")) {
  const steps = [...figure.querySelectorAll(".ds-flow-step")];
  const controls = document.createElement("div");
  controls.className = "ds-flow-controls";

  const previous = document.createElement("button");
  const next = document.createElement("button");
  const status = document.createElement("output");
  previous.type = next.type = "button";
  previous.textContent = "上一步";
  next.textContent = "下一步";
  status.setAttribute("aria-live", "polite");
  controls.append(previous, next, status);
  figure.append(controls);

  let index = 0;
  function showStep(stepIndex) {
    steps[index].hidden = true;
    index = stepIndex;
    const step = steps[index];
    step.hidden = false;
    status.textContent = `${index + 1} / ${steps.length}`;
    status.setAttribute("aria-label", `第 ${index + 1} 步，共 ${steps.length} 步。${step.getAttribute("aria-label")}`);
    previous.disabled = index === 0;
    next.disabled = index === steps.length - 1;
  }

  for (const step of steps) step.hidden = true;
  showStep(0);
  previous.addEventListener("click", () => showStep(index - 1));
  next.addEventListener("click", () => showStep(index + 1));
}
