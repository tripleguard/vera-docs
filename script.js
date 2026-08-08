const header = document.querySelector("#site-header");
const menuButton = document.querySelector(".mobile-menu-button");
const mobileNav = document.querySelector("#mobile-nav");
const progress = document.querySelector("#reading-progress");
const sections = [...document.querySelectorAll(".doc-section")];
const sidebarLinks = [...document.querySelectorAll(".sidebar-nav a, .versions-jump")];
const searchWidgets = [...document.querySelectorAll("[data-search]")];

const updateHeader = () => {
  header?.classList.toggle("site-header-scrolled", window.scrollY > 12);
};

const updateProgress = () => {
  if (!progress) return;
  const height = document.documentElement.scrollHeight - window.innerHeight;
  const value = height > 0 ? Math.min(window.scrollY / height, 1) : 0;
  progress.style.transform = `scaleX(${value})`;
};

const closeMenu = () => {
  menuButton?.setAttribute("aria-expanded", "false");
  menuButton?.setAttribute("aria-label", "Открыть меню");
  mobileNav?.classList.remove("is-open");
};

menuButton?.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!open));
  menuButton.setAttribute("aria-label", open ? "Открыть меню" : "Закрыть меню");
  mobileNav?.classList.toggle("is-open", !open);
});

mobileNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeMenu);
});

document.querySelectorAll(".docs-content table").forEach((table) => {
  if (table.closest(".docs-table-wrap")) return;
  const wrapper = document.createElement("div");
  wrapper.className = "docs-table-wrap";
  table.parentNode?.insertBefore(wrapper, table);
  wrapper.appendChild(table);
});

document.querySelectorAll(".docs-content pre").forEach((block) => {
  if (!block.closest(".code-wrap")) {
    const wrapper = document.createElement("div");
    wrapper.className = "code-wrap";
    block.parentNode?.insertBefore(wrapper, block);
    wrapper.appendChild(block);
  }

  const wrapper = block.closest(".code-wrap");
  if (!wrapper || wrapper.querySelector(".copy-button")) return;

  const button = document.createElement("button");
  button.className = "copy-button";
  button.type = "button";
  button.textContent = "Копировать";
  button.setAttribute("aria-label", "Скопировать код");

  button.addEventListener("click", async () => {
    const code = block.querySelector("code")?.textContent ?? block.textContent ?? "";
    try {
      await navigator.clipboard.writeText(code);
      button.textContent = "Готово";
    } catch {
      button.textContent = "Не удалось";
    }
    window.setTimeout(() => {
      button.textContent = "Копировать";
    }, 1600);
  });

  wrapper.appendChild(button);
});

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.querySelector("h2")?.id;
        sidebarLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
        });
      });
    },
    { rootMargin: "-18% 0px -68% 0px" },
  );

  sections.forEach((section) => sectionObserver.observe(section));
}

const normalizeSearchText = (value) => value
  .toLocaleLowerCase("ru")
  .replaceAll("ё", "е")
  .replace(/\s+/g, " ")
  .trim();

const tokenizeSearchText = (value) => normalizeSearchText(value).match(/[\p{L}\p{N}+#.]+/gu) ?? [];

const searchEntries = [...document.querySelectorAll(".doc-section h2, .doc-section h3")].map((heading) => {
  const title = heading.textContent?.trim() ?? "Раздел";
  const textParts = [title];
  let node = heading.nextElementSibling;

  while (node && !node.matches("h2, h3")) {
    textParts.push(node.textContent ?? node.innerText ?? "");
    node = node.nextElementSibling;
  }

  const text = textParts
    .join(" ")
    .replaceAll("Копировать", "")
    .replace(/\s+/g, " ")
    .trim();
  const normalizedTitle = normalizeSearchText(title);
  const normalizedText = normalizeSearchText(text);
  return {
    title,
    text,
    normalizedTitle,
    normalizedText,
    words: tokenizeSearchText(normalizedText),
    href: `#${heading?.id ?? "overview"}`,
  };
});

const isNearWord = (queryWord, word) => {
  if (word.includes(queryWord)) return true;
  if (word.length >= 4 && queryWord.includes(word) && queryWord.length - word.length <= 3) return true;
  if (queryWord.length < 5 || Math.abs(queryWord.length - word.length) > 1) return false;

  let leftIndex = 0;
  let rightIndex = 0;
  let edits = 0;
  while (leftIndex < queryWord.length && rightIndex < word.length) {
    if (queryWord[leftIndex] === word[rightIndex]) {
      leftIndex += 1;
      rightIndex += 1;
      continue;
    }

    if (
      queryWord[leftIndex] === word[rightIndex + 1]
      && queryWord[leftIndex + 1] === word[rightIndex]
    ) {
      edits += 1;
      leftIndex += 2;
      rightIndex += 2;
    } else if (queryWord.length > word.length) {
      edits += 1;
      leftIndex += 1;
    } else if (word.length > queryWord.length) {
      edits += 1;
      rightIndex += 1;
    } else {
      edits += 1;
      leftIndex += 1;
      rightIndex += 1;
    }

    if (edits > 1) return false;
  }

  return edits + (queryWord.length - leftIndex) + (word.length - rightIndex) <= 1;
};

const matchesEntry = (entry, queryWords) => queryWords.every((queryWord) => (
  entry.normalizedText.includes(queryWord)
  || entry.words.some((word) => isNearWord(queryWord, word))
));

const scoreEntry = (entry, queryWords) => queryWords.reduce((score, queryWord) => {
  if (entry.normalizedTitle === queryWord) return score + 12;
  if (entry.normalizedTitle.startsWith(queryWord)) return score + 8;
  if (entry.normalizedTitle.includes(queryWord)) return score + 5;
  if (tokenizeSearchText(entry.normalizedTitle).some((word) => isNearWord(queryWord, word))) {
    return score + 4;
  }
  return score + 1;
}, 0);

const makeExcerpt = (text, queryWords) => {
  const normalizedText = normalizeSearchText(text);
  const exactIndexes = queryWords
    .map((word) => normalizedText.indexOf(word))
    .filter((index) => index >= 0);
  const index = exactIndexes.length ? Math.min(...exactIndexes) : 0;
  let start = Math.max(0, index < 0 ? 0 : index - 54);
  if (start > 0) {
    const wordBoundary = text.indexOf(" ", start);
    start = wordBoundary < 0 ? start : wordBoundary + 1;
  }
  const excerpt = text.slice(start, start + 150).trim();
  return `${start > 0 ? "…" : ""}${excerpt}${start + 150 < text.length ? "…" : ""}`;
};

const appendHighlightedText = (element, text, queryWords) => {
  const words = queryWords.filter((word) => word.length > 1);
  if (!words.length) {
    element.textContent = text;
    return;
  }

  const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const expression = new RegExp(`(${escaped.join("|")})`, "giu");
  let lastIndex = 0;

  for (const match of text.matchAll(expression)) {
    const index = match.index ?? 0;
    element.append(document.createTextNode(text.slice(lastIndex, index)));
    const mark = document.createElement("mark");
    mark.textContent = match[0];
    element.append(mark);
    lastIndex = index + match[0].length;
  }

  element.append(document.createTextNode(text.slice(lastIndex)));
};

const formatResultCount = (count) => {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} результатов`;
  if (last === 1) return `${count} результат`;
  if (last >= 2 && last <= 4) return `${count} результата`;
  return `${count} результатов`;
};

const setupSearch = (widget) => {
  const input = widget.querySelector("input");
  const results = widget.querySelector(".docs-search-results");
  if (!input || !results) return;

  let activeIndex = -1;

  const closeResults = ({ clear = false } = {}) => {
    results.hidden = true;
    results.replaceChildren();
    widget.classList.remove("is-search-open");
    input.setAttribute("aria-expanded", "false");
    activeIndex = -1;
    if (clear) input.value = "";
  };

  const setActiveResult = (index) => {
    const links = [...results.querySelectorAll(".search-results-list a")];
    if (!links.length) return;
    activeIndex = (index + links.length) % links.length;
    links.forEach((link, linkIndex) => link.classList.toggle("is-active", linkIndex === activeIndex));
    links[activeIndex].scrollIntoView({ block: "nearest" });
  };

  const renderResults = () => {
    const query = input.value.trim();
    const queryWords = tokenizeSearchText(query);
    results.replaceChildren();
    activeIndex = -1;

    if (!queryWords.length) {
      closeResults();
      return;
    }

    searchWidgets.forEach((otherWidget) => {
      if (otherWidget === widget) return;
      otherWidget.classList.remove("is-search-open");
      const otherResults = otherWidget.querySelector(".docs-search-results");
      if (otherResults) otherResults.hidden = true;
    });

    const matches = searchEntries
      .filter((entry) => matchesEntry(entry, queryWords))
      .sort((left, right) => scoreEntry(right, queryWords) - scoreEntry(left, queryWords));

    const resultsHeader = document.createElement("div");
    resultsHeader.className = "search-results-header";
    const headingWrap = document.createElement("div");
    headingWrap.className = "search-results-heading";
    const resultsTitle = document.createElement("strong");
    resultsTitle.textContent = `Поиск: «${query}»`;
    const resultMeta = document.createElement("span");
    resultMeta.textContent = `${formatResultCount(matches.length)} · ↑↓ выбрать · Enter открыть`;
    headingWrap.append(resultsTitle, resultMeta);

    const closeButton = document.createElement("button");
    closeButton.className = "search-close";
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Закрыть поиск");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", () => {
      closeResults({ clear: true });
      input.focus();
    });
    resultsHeader.append(headingWrap, closeButton);
    results.append(resultsHeader);

    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "search-empty";
      empty.textContent = "Ничего не найдено. Попробуйте другой запрос.";
      results.appendChild(empty);
    } else {
      const list = document.createElement("div");
      list.className = "search-results-list";
      list.setAttribute("role", "listbox");
      matches.slice(0, 12).forEach((entry) => {
        const link = document.createElement("a");
        link.href = entry.href;
        link.setAttribute("role", "option");

        const title = document.createElement("strong");
        title.textContent = entry.title;
        const excerpt = document.createElement("span");
        appendHighlightedText(excerpt, makeExcerpt(entry.text, queryWords), queryWords);

        link.append(title, excerpt);
        link.addEventListener("click", () => closeResults({ clear: true }));
        list.appendChild(link);
      });
      results.appendChild(list);
    }

    widget.classList.add("is-search-open");
    results.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };

  input.addEventListener("input", renderResults);
  input.addEventListener("focus", () => {
    if (input.value.trim()) renderResults();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveResult(activeIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveResult(activeIndex - 1);
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      results.querySelectorAll(".search-results-list a")[activeIndex]?.click();
    } else if (event.key === "Escape") {
      closeResults({ clear: true });
      input.blur();
    }
  });

  document.addEventListener("click", (event) => {
    if (!widget.contains(event.target)) closeResults();
  });
};

searchWidgets.forEach(setupSearch);

document.addEventListener("keydown", (event) => {
  const target = event.target;
  const editing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
  if (event.key === "/" && !editing) {
    event.preventDefault();
    const visibleSearch = searchWidgets.find((widget) => widget.getBoundingClientRect().width > 0);
    visibleSearch?.querySelector("input")?.focus();
  }
});

document.querySelectorAll(".mobile-toc a").forEach((link) => {
  link.addEventListener("click", () => {
    link.closest("details")?.removeAttribute("open");
  });
});

updateHeader();
updateProgress();
window.addEventListener("scroll", updateHeader, { passive: true });
window.addEventListener("scroll", updateProgress, { passive: true });
