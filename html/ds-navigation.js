(() => {
  const lessons = [...document.querySelectorAll(".ds-workspace [data-lesson]")];
  const badgeBars = [...document.querySelectorAll("[data-ds-badges]")];
  const chapterLinks = document.querySelectorAll("[data-ds-chapter]");
  const tocs = document.querySelectorAll("[data-ds-toc]");

  function setCurrent(link, selected, value) {
    if (selected) {
      link.setAttribute("aria-current", value);
    } else {
      link.removeAttribute("aria-current");
    }
  }

  function showLesson() {
    const target = document.getElementById(location.hash.slice(1));
    const lesson = target?.closest("[data-lesson]")
      ?? lessons.find((candidate) => target && candidate.dataset.dsGroup === target.id)
      ?? lessons[0];
    const group = lesson.dataset.dsGroup;
    const selectedBar = badgeBars.find((bar) => bar.id === group);
    const section = target?.closest(".lesson-section");

    for (const candidate of lessons) {
      candidate.hidden = candidate !== lesson;
    }
    for (const bar of badgeBars) {
      bar.hidden = bar !== selectedBar;
      for (const link of bar.querySelectorAll("a")) {
        setCurrent(link, !bar.hidden && link.hash === `#${lesson.id}`, "true");
      }
    }
    for (const link of chapterLinks) {
      const active = link.hash === `#${group ?? lesson.id}`;
      link.classList.toggle("tree-active", active);
      setCurrent(link, active, "location");
      if (active) {
        const branch = link.closest("details");
        if (branch) branch.open = true;
      }
    }
    for (const toc of tocs) {
      toc.hidden = toc.dataset.dsToc !== lesson.id;
      for (const link of toc.querySelectorAll("a")) {
        setCurrent(link, !toc.hidden && link.hash === `#${section?.id}`, "location");
      }
    }
    document.title = `${lesson.querySelector("h1").textContent} · DS · 观解 · Guanjie`;
    const scrollTarget = target === lesson ? selectedBar ?? target : target;
    scrollTarget?.scrollIntoView();
  }

  window.addEventListener("hashchange", showLesson);
  showLesson();
})();
