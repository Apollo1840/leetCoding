(() => {
  const storageKey = "guanjie.problemView";
  const root = document.documentElement;
  const icons = `
    <svg class="eye-open" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/>
      <circle cx="12" cy="12" r="2.5"/>
    </svg>
    <svg class="eye-closed" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 9c2.1 3.2 5.1 5 9 5s6.9-1.8 9-5M6 12.1l-2 2.4m6-1-1 3m5-3 1 3m3-4.4 2 2.4"/>
    </svg>`;

  function readPreference() {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return undefined;
    }
  }

  const modeOf = value => value?.startsWith("closed:") ? "closed" : "open";
  let preference = readPreference();
  root.dataset.problemView = modeOf(preference);

  document.addEventListener("DOMContentLoaded", () => {
    const savedStatementStates = new WeakMap();
    const options = [...document.querySelectorAll("[data-problem-view-settings] input")];

    function setCardView(card, mode) {
      const eye = card.querySelector("[data-problem-eye]");
      const statement = card.querySelector(":scope > .problem-statement");
      const summary = statement.querySelector("summary");
      const closed = mode === "closed";

      if (closed) {
        if (!savedStatementStates.has(statement)) savedStatementStates.set(statement, statement.open);
        statement.open = true;
        summary.setAttribute("aria-disabled", "true");
        summary.setAttribute("tabindex", "-1");
      } else {
        if (savedStatementStates.has(statement)) {
          statement.open = savedStatementStates.get(statement);
          savedStatementStates.delete(statement);
        }
        summary.removeAttribute("aria-disabled");
        summary.removeAttribute("tabindex");
      }

      card.dataset.problemView = mode;
      eye.setAttribute("aria-pressed", String(closed));
      eye.title = closed ? "显示解题讲解" : "只看完整题目";
    }

    function initializeCards(container) {
      for (const card of container.querySelectorAll(".problem-card")) {
        const eye = card.querySelector("[data-problem-eye]");
        if (!eye?.hidden) continue;
        eye.innerHTML = icons;
        setCardView(card, root.dataset.problemView);
        eye.hidden = false;
      }
    }

    function setGlobalView(mode) {
      root.dataset.problemView = mode;
      for (const eye of document.querySelectorAll("[data-problem-eye]:not([hidden])")) {
        setCardView(eye.closest(".problem-card"), mode);
      }
      options.forEach(option => { option.checked = option.value === mode; });
    }

    initializeCards(document);
    setGlobalView(root.dataset.problemView);

    document.addEventListener("click", event => {
      const eye = event.target.closest("[data-problem-eye]");
      if (eye) {
        const card = eye.closest(".problem-card");
        setCardView(card, card.dataset.problemView === "closed" ? "open" : "closed");
      }
      if (event.target.closest('.problem-statement > summary[aria-disabled="true"]')) {
        event.preventDefault();
      }
    });

    for (const option of options) {
      option.addEventListener("click", () => {
        setGlobalView(option.value);
        preference = `${option.value}:${Date.now()}`;
        try {
          localStorage.setItem(storageKey, preference);
        } catch {
          // The current page still switches if storage is unavailable.
        }
      });
    }

    window.addEventListener("storage", event => {
      if (event.key !== storageKey && event.key !== null) return;
      preference = event.newValue;
      setGlobalView(modeOf(preference));
    });

    window.addEventListener("pageshow", event => {
      if (!event.persisted) return;
      const stored = readPreference();
      if (stored === undefined || stored === preference) return;
      preference = stored;
      setGlobalView(modeOf(preference));
    });

    const samples = document.querySelector("[data-problem-card-samples]");
    if (samples) {
      new MutationObserver(() => initializeCards(samples)).observe(samples, { childList: true });
    }
  });
})();
