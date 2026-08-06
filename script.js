const header = document.querySelector("#site-header");
const menuButton = document.querySelector(".mobile-menu-button");
const mobileNav = document.querySelector("#mobile-nav");
const progress = document.querySelector("#reading-progress");
const sections = [...document.querySelectorAll(".doc-section")];
const sidebarLinks = [...document.querySelectorAll(".sidebar-nav a")];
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

const searchEntries = sections.map((section) => {
  const heading = section.querySelector("h2");
  const title = heading?.textContent?.trim() ?? "Раздел";
  const text = section.innerText
    ?.replaceAll("Копировать", "")
    .replace(/\s+/g, " ")
    .trim() ?? title;
  return {
    title,
    text,
    normalizedTitle: normalizeSearchText(title),
    normalizedText: normalizeSearchText(text),
    href: `#${heading?.id ?? "overview"}`,
  };
});

const makeExcerpt = (text, query) => {
  const normalizedText = normalizeSearchText(text);
  const index = normalizedText.indexOf(query);
  let start = Math.max(0, index < 0 ? 0 : index - 54);
  if (start > 0) {
    const wordBoundary = text.indexOf(" ", start);
    start = wordBoundary < 0 ? start : wordBoundary + 1;
  }
  const excerpt = text.slice(start, start + 150).trim();
  return `${start > 0 ? "…" : ""}${excerpt}${start + 150 < text.length ? "…" : ""}`;
};

const setupSearch = (widget) => {
  const input = widget.querySelector("input");
  const results = widget.querySelector(".docs-search-results");
  if (!input || !results) return;

  let activeIndex = -1;

  const closeResults = ({ clear = false } = {}) => {
    results.hidden = true;
    results.replaceChildren();
    input.setAttribute("aria-expanded", "false");
    activeIndex = -1;
    if (clear) input.value = "";
  };

  const setActiveResult = (index) => {
    const links = [...results.querySelectorAll("a")];
    if (!links.length) return;
    activeIndex = (index + links.length) % links.length;
    links.forEach((link, linkIndex) => link.classList.toggle("is-active", linkIndex === activeIndex));
    links[activeIndex].scrollIntoView({ block: "nearest" });
  };

  const renderResults = () => {
    const query = normalizeSearchText(input.value);
    results.replaceChildren();
    activeIndex = -1;

    if (!query) {
      closeResults();
      return;
    }

    const matches = searchEntries
      .filter((entry) => entry.normalizedText.includes(query))
      .sort((left, right) => {
        const leftTitle = left.normalizedTitle.includes(query) ? 1 : 0;
        const rightTitle = right.normalizedTitle.includes(query) ? 1 : 0;
        return rightTitle - leftTitle;
      })
      .slice(0, 7);

    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "search-empty";
      empty.textContent = "Ничего не найдено";
      results.appendChild(empty);
    } else {
      matches.forEach((entry) => {
        const link = document.createElement("a");
        link.href = entry.href;
        link.setAttribute("role", "option");

        const title = document.createElement("strong");
        title.textContent = entry.title;
        const excerpt = document.createElement("span");
        excerpt.textContent = makeExcerpt(entry.text, query);

        link.append(title, excerpt);
        link.addEventListener("click", () => closeResults({ clear: true }));
        results.appendChild(link);
      });
    }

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
      results.querySelectorAll("a")[activeIndex]?.click();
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
