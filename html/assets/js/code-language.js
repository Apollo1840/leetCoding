(() => {
  const storageKey = "guanjie.codeLanguage";
  const root = document.documentElement;

  function applyLanguage(value) {
    root.dataset.codeLanguage = value === "java" ? "java" : "python";
  }

  function restoreLanguage() {
    try {
      applyLanguage(localStorage.getItem(storageKey));
    } catch {
      // Keep the current selection if storage is unavailable.
    }
  }

  applyLanguage("python");
  restoreLanguage();

  document.addEventListener("DOMContentLoaded", () => {
    const settings = document.querySelector("[data-code-settings]");
    if (!settings) return;
    const summary = settings.querySelector("summary");
    const options = [...settings.querySelectorAll('input[name="code-language"]')];

    function syncOptions() {
      options.forEach(option => {
        option.checked = option.value === root.dataset.codeLanguage;
      });
    }

    syncOptions();
    options.forEach(option => option.addEventListener("change", () => {
      applyLanguage(option.value);
      try {
        localStorage.setItem(storageKey, root.dataset.codeLanguage);
      } catch {
        // The current page still switches if storage is unavailable.
      }
    }));

    window.addEventListener("storage", event => {
      if (event.key !== storageKey && event.key !== null) return;
      applyLanguage(event.newValue);
      syncOptions();
    });
    window.addEventListener("pageshow", event => {
      if (!event.persisted) return;
      restoreLanguage();
      syncOptions();
    });
    document.addEventListener("click", event => {
      if (settings.open && !settings.contains(event.target)) settings.open = false;
    });
    settings.addEventListener("keydown", event => {
      if (event.key !== "Escape" || !settings.open) return;
      event.preventDefault();
      settings.open = false;
      summary.focus();
    });
  });
})();
