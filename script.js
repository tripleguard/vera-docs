const header = document.querySelector("#site-header");
const menuButton = document.querySelector(".mobile-menu-button");
const mobileNav = document.querySelector("#mobile-nav");
const progress = document.querySelector("#reading-progress");
const searchInput = document.querySelector(".docs-search input");
const sections = [...document.querySelectorAll(".doc-section")];
const sidebarLinks = [...document.querySelectorAll(".sidebar-nav a")];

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

document.querySelectorAll(".code-block, pre").forEach((block) => {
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
    await navigator.clipboard.writeText(code);
    button.textContent = "Готово";
    window.setTimeout(() => {
      button.textContent = "Копировать";
    }, 1600);
  });

  wrapper.appendChild(button);
});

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

const filterSections = (query) => {
  const normalized = query.trim().toLocaleLowerCase("ru");
  sections.forEach((section) => {
    const visible = !normalized || section.textContent.toLocaleLowerCase("ru").includes(normalized);
    section.hidden = !visible;
  });
};

searchInput?.addEventListener("input", (event) => {
  filterSections(event.currentTarget.value);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement?.tagName !== "INPUT") {
    event.preventDefault();
    searchInput?.focus();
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
