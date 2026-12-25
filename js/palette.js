/* ==========================================================================
   palette.js — Ctrl/Cmd+K: search the thirteen projects, jump to a section,
   or run a small page action. Nothing here touches an account or sends
   anything; every command moves the reader or copies what is already on the
   page. Desktop only: a phone has no keyboard to open it with.
   ========================================================================== */

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

const KIND_LABEL = { project: "Project", section: "Section", action: "Action" };

export function mountPalette({ projects = [], newWork = [], stages = [], site = {} } = {}) {
  const root = document.getElementById("palette");
  const input = document.getElementById("palette-q");
  const list = document.getElementById("palette-list");
  const statusEl = root ? root.querySelector("[data-palette-status]") : null;
  const opener = document.getElementById("cmdk");
  if (!root || !input || !list) return null;

  /* ---------- the commands ---------- */

  function jumpToCard(slug) {
    const card = document.querySelector('[data-slug="' + slug + '"]');
    if (!card) return;
    if (card.hidden) {
      const all = document.querySelector('#filters button[data-cat="All"]');
      if (all) all.click();
    }
    card.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "center" });
    card.classList.remove("is-hit");
    void card.offsetWidth;
    card.classList.add("is-hit");
    window.setTimeout(() => card.classList.remove("is-hit"), 1900);
  }

  function jumpToSection(id) {
    const section = document.getElementById(id);
    if (section) section.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
  }

  function soundButton() {
    return document.getElementById("sound");
  }

  function soundOn() {
    const b = soundButton();
    return !!b && b.getAttribute("aria-pressed") === "true";
  }

  const items = [];

  [...newWork, ...projects].forEach((p) => {
    items.push({
      kind: "project",
      key: "project:" + p.slug,
      label: p.title,
      hint: p.meta,
      haystack: [p.title, p.subtitle, p.category, p.meta, (p.tags || []).join(" ")].join(" ").toLowerCase(),
      run: () => jumpToCard(p.slug),
    });
  });

  stages.forEach((s) => {
    items.push({
      kind: "section",
      key: "section:" + s.id,
      label: s.num + " " + s.name,
      hint: s.hint,
      haystack: (s.num + " " + s.name + " " + s.hint + " " + s.headline).toLowerCase(),
      run: () => jumpToSection(s.id),
    });
  });

  items.push({
    kind: "action",
    key: "action:copy-email",
    label: "Copy email",
    hint: site.email || "",
    haystack: ("copy email address mail " + (site.email || "")).toLowerCase(),
    run: async () => {
      try {
        await navigator.clipboard.writeText(site.email);
        setStatus("Copied " + site.email);
      } catch (err) {
        setStatus("Copy failed. The address is " + site.email);
      }
      window.setTimeout(close, 900);
    },
  });

  items.push({
    kind: "action",
    key: "action:cv",
    label: "Open CV",
    hint: site.cvName || "Abdulmunem-Medhat-CV.pdf",
    haystack: "open cv resume pdf curriculum",
    run: () => {
      close();
      window.open(site.cv || "Abdulmunem-Medhat-CV.pdf", "_blank", "noopener");
    },
  });

  items.push({
    kind: "action",
    key: "action:sound",
    label: () => (soundOn() ? "Turn the sound off" : "Turn the sound on"),
    hint: "generated audio",
    haystack: "sound audio mute unmute music",
    run: () => {
      const b = soundButton();
      if (b) b.click();
      setStatus(soundOn() ? "Sound on" : "Sound off");
      window.setTimeout(close, 700);
    },
  });

  /* ---------- rendering ---------- */

  let results = [];
  let active = 0;
  let open = false;
  let lastFocus = null;

  const labelOf = (item) => (typeof item.label === "function" ? item.label() : item.label);

  function score(item, q) {
    if (!q) return 1;
    const label = labelOf(item).toLowerCase();
    const hay = item.haystack || label;
    const words = q.split(/\s+/).filter(Boolean);
    let total = 0;
    for (const w of words) {
      const inLabel = label.indexOf(w);
      const inHay = hay.indexOf(w);
      if (inLabel < 0 && inHay < 0) return 0;
      total += inLabel === 0 ? 6 : inLabel > 0 ? 4 : 1;
    }
    return total;
  }

  function render() {
    const q = input.value.trim().toLowerCase();
    results = items
      .map((item) => ({ item, s: score(item, q) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 9)
      .map((r) => r.item);

    if (!results.length) {
      list.innerHTML = '<li class="palette-empty" role="option" aria-disabled="true">Nothing matches that.</li>';
      active = -1;
      input.removeAttribute("aria-activedescendant");
      return;
    }

    if (active < 0 || active >= results.length) active = 0;
    list.innerHTML = results
      .map((item, i) => {
        const label = labelOf(item);
        const hint = typeof item.hint === "function" ? item.hint() : item.hint;
        return (
          '<li id="palette-item-' +
          i +
          '" role="option" data-index="' +
          i +
          '" aria-selected="' +
          (i === active ? "true" : "false") +
          '">' +
          '<span class="p-label">' +
          escapeHtml(label) +
          "</span>" +
          (hint ? '<span class="p-hint">' + escapeHtml(hint) + "</span>" : "") +
          '<span class="p-kind">' +
          KIND_LABEL[item.kind] +
          "</span></li>"
        );
      })
      .join("");
    input.setAttribute("aria-activedescendant", "palette-item-" + active);
  }

  function setActive(next) {
    if (!results.length) return;
    active = (next + results.length) % results.length;
    const nodes = Array.from(list.children);
    nodes.forEach((n, i) => n.setAttribute("aria-selected", i === active ? "true" : "false"));
    const node = nodes[active];
    if (node) {
      node.scrollIntoView({ block: "nearest" });
      input.setAttribute("aria-activedescendant", node.id);
    }
  }

  function runActive() {
    const item = results[active];
    if (!item) return;
    const keepOpen = item.key === "action:copy-email";
    if (!keepOpen) close();
    item.run();
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function openPalette() {
    if (open) return;
    open = true;
    lastFocus = document.activeElement;
    root.hidden = false;
    input.value = "";
    setStatus("");
    active = 0;
    render();
    input.focus();
  }

  function close() {
    if (!open) return;
    open = false;
    root.hidden = true;
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    lastFocus = null;
  }

  /* ---------- events ---------- */

  input.addEventListener("input", () => {
    active = 0;
    render();
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive(active + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(active - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      runActive();
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(results.length - 1);
    }
  });

  list.addEventListener("mousemove", (e) => {
    const row = e.target.closest("[data-index]");
    if (!row) return;
    const i = Number(row.getAttribute("data-index"));
    if (i !== active) setActive(i);
  });

  list.addEventListener("click", (e) => {
    const row = e.target.closest("[data-index]");
    if (!row) return;
    active = Number(row.getAttribute("data-index"));
    runActive();
  });

  root.addEventListener("mousedown", (e) => {
    if (e.target === root) close();
  });

  if (opener) {
    opener.addEventListener("click", () => {
      if (open) close();
      else openPalette();
    });
  }

  document.addEventListener("keydown", (e) => {
    const key = (e.key || "").toLowerCase();
    if ((e.metaKey || e.ctrlKey) && key === "k") {
      e.preventDefault();
      if (open) close();
      else openPalette();
      return;
    }
    if (open && e.key === "Escape") {
      e.preventDefault();
      close();
    }
  });

  /* the shortcut hint follows the platform */
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
  if (opener) {
    const key = opener.querySelector(".cmdk-key");
    if (key) key.textContent = isMac ? "⌘K" : "Ctrl K";
    opener.setAttribute("aria-keyshortcuts", isMac ? "Meta+K" : "Control+K");
  }

  return { open: openPalette, close };
}
