(() => {
  function copyWithSelection(text, button) {
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.style.cssText = "position:fixed;inset:0 auto auto 0;opacity:0";
    document.body.append(field);
    field.select();
    try {
      return document.execCommand("copy");
    } finally {
      field.remove();
      button.focus({ preventScroll: true });
    }
  }

  for (const section of document.querySelectorAll("[data-leetcode-challenges]")) {
    const button = section.querySelector("[data-copy-challenges]");
    const status = section.querySelector('[role="status"]');
    button.hidden = false;
    button.addEventListener("click", async () => {
      const text = Array.from(section.querySelectorAll("li"), (item) => {
        const title = item.textContent.trim();
        const url = item.querySelector("[data-challenge-url]")?.href;
        return url ? `${title} — ${url}` : title;
      }).join("\n");
      status.textContent = "";
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch {
        // The clipboard API can be blocked by browser permissions.
      }
      if (!copied) {
        try {
          copied = copyWithSelection(text, button);
        } catch {
          // Some browsers also block the selection-based copy command.
        }
      }
      status.textContent = copied ? "已复制全部题目" : "复制失败，请手动选取题目。";
    });
  }
})();
