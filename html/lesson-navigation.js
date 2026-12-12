(() => {
  const lessons = [...document.querySelectorAll("main[data-lesson], main [data-lesson]")];
  const chapters = [...document.querySelectorAll("[data-chapter-link]")];
  const branches = document.querySelectorAll(".sidebar details.tree");
  const topicBars = [...document.querySelectorAll("[data-lesson-topics]")];
  const contents = document.querySelectorAll("[data-lesson-toc]");
  const defaultChapter = chapters.find((link) => link.pathname === location.pathname);
  const defaultTarget = defaultChapter && document.getElementById(defaultChapter.hash.slice(1));
  const titleCategory = lessons[0].closest("main").dataset.lessonTitle;

  function setCurrent(link, active, value = "location") {
    if (active) link.setAttribute("aria-current", value);
    else link.removeAttribute("aria-current");
  }

  function lessonFor(target) {
    if (target?.matches("[data-lesson-topics]")) {
      const firstTopic = target.querySelector("a");
      return document.getElementById(firstTopic.hash.slice(1));
    }
    return target?.closest("[data-lesson]");
  }

  function showLesson() {
    const target = document.getElementById(location.hash.slice(1));
    const lesson = lessonFor(target) ?? lessonFor(defaultTarget) ?? lessons[0];
    const chapter = lesson.dataset.lessonGroup ?? lesson.id;
    const currentChapter = chapters.find((link) =>
      link.pathname === location.pathname && link.hash === `#${chapter}`);
    const currentBranch = currentChapter?.closest("details.tree");
    const currentTopics = topicBars.find((bar) => bar.id === lesson.dataset.lessonGroup);

    for (const candidate of lessons) candidate.hidden = candidate !== lesson;
    for (const link of chapters) {
      const active = link === currentChapter;
      link.classList.toggle("tree-active", active);
      setCurrent(link, active);
    }
    for (const branch of branches) {
      const active = branch === currentBranch;
      branch.open = active;
      setCurrent(branch.querySelector("summary a"), active, "true");
    }
    for (const bar of topicBars) {
      bar.hidden = bar !== currentTopics;
      for (const link of bar.querySelectorAll("a")) {
        setCurrent(link, !bar.hidden && link.hash === `#${lesson.id}`, "true");
      }
    }
    for (const toc of contents) {
      toc.hidden = toc.dataset.lessonToc !== lesson.id;
      const links = [...toc.querySelectorAll("a")];
      const activeLink = !toc.hidden && target && links.findLast((link) =>
        document.getElementById(link.hash.slice(1))?.contains(target));
      for (const link of links) setCurrent(link, link === activeLink);
    }

    if (titleCategory !== undefined) {
      const title = lesson.querySelector("h1").textContent;
      document.title = [title, titleCategory, "观解", "Guanjie"].filter(Boolean).join(" · ");
    }
    const scrollTarget = target === lesson ? currentTopics ?? lesson : target;
    scrollTarget?.scrollIntoView();
  }

  window.addEventListener("hashchange", showLesson);
  showLesson();
})();
