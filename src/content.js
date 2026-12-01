// SlashPrompt Content Script — Universal // Command Palette (Shadow DOM isolated)
(function () {
  if (window.__slashPromptLoaded) return;
  window.__slashPromptLoaded = true;

  const CONFIG = window.SLASHPROMPT_CONFIG;
  const I18N = window.SLASHPROMPT_I18N;
  const BUILTIN_TOKENS = new Set(["date", "time", "url", "title", "clipboard"]);

  let state = {
    prompts: [],
    settings: { trigger: CONFIG.DEFAULT_TRIGGER, enabled: true, syncEnabled: false, language: "auto" },
    license: { isPro: false }
  };

  function tr(key, vars) {
    return I18N ? I18N.t(key, state.settings?.language || "auto", vars) : key;
  }

  let hostEl = null;
  let shadowRoot = null;
  let paletteEl = null;
  let modalEl = null;

  let isOpen = false;
  let filteredPrompts = [];
  let activeIndex = 0;
  let activeContext = null; // { el, type: 'input' | 'contenteditable', start, end, node, range, triggerLen, query }

  function loadState() {
    chrome.runtime.sendMessage({ type: "GET_STATE" }, (res) => {
      if (chrome.runtime.lastError || !res?.ok) return;
      state.prompts = res.prompts || [];
      state.settings = res.settings || state.settings;
      state.license = res.license || { isPro: false };
    });
  }

  loadState();

  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === "local" || area === "sync") {
      loadState();
    }
  });

  function isEditableElement(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName;
    if (tag === "TEXTAREA") return !el.readOnly && !el.disabled;
    if (tag === "INPUT") {
      const allowedTypes = new Set(["text", "search", "url", "email", "tel", ""]);
      return allowedTypes.has((el.type || "").toLowerCase()) && !el.readOnly && !el.disabled;
    }
    return false;
  }

  function ensureShadowUI() {
    if (shadowRoot) return;
    hostEl = document.createElement("div");
    hostEl.id = "slashprompt-shadow-host";
    hostEl.style.position = "fixed";
    hostEl.style.top = "0";
    hostEl.style.left = "0";
    hostEl.style.width = "0";
    hostEl.style.height = "0";
    hostEl.style.zIndex = "2147483647";
    shadowRoot = hostEl.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif; }
      .sp-palette {
        position: fixed;
        width: 340px;
        max-width: calc(100vw - 24px);
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid #334155;
        border-radius: 12px;
        box-shadow: 0 18px 45px rgba(2, 6, 23, 0.55), 0 0 0 1px rgba(148, 163, 184, 0.08);
        overflow: hidden;
        display: none;
        animation: spFadeIn 110ms ease-out;
      }
      @keyframes spFadeIn {
        from { opacity: 0; transform: translateY(4px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .sp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 12px;
        background: #1e293b;
        border-bottom: 1px solid #334155;
        font-size: 11px;
        color: #94a3b8;
      }
      .sp-brand {
        display: flex;
        align-items: center;
        gap: 6px;
        font-weight: 600;
        color: #e2e8f0;
      }
      .sp-badge {
        background: #6366f1;
        color: #ffffff;
        padding: 1px 5px;
        border-radius: 4px;
        font-size: 10px;
        font-weight: 700;
      }
      .sp-query {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        color: #a5b4fc;
      }
      .sp-list {
        max-height: 256px;
        overflow-y: auto;
        padding: 6px;
      }
      .sp-item {
        padding: 8px 10px;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 3px;
        transition: background 80ms ease;
      }
      .sp-item.active, .sp-item:hover {
        background: #1e293b;
      }
      .sp-item.active {
        box-shadow: inset 2px 0 0 #818cf8;
      }
      .sp-item-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .sp-title {
        font-size: 13px;
        font-weight: 600;
        color: #f8fafc;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sp-meta {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
      }
      .sp-slug {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        color: #a5b4fc;
        background: rgba(99, 102, 241, 0.16);
        padding: 1px 6px;
        border-radius: 5px;
      }
      .sp-cat {
        font-size: 10px;
        color: #94a3b8;
        background: #0f172a;
        border: 1px solid #334155;
        padding: 1px 5px;
        border-radius: 4px;
      }
      .sp-preview {
        font-size: 11.5px;
        color: #94a3b8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sp-empty {
        padding: 18px 12px;
        text-align: center;
        font-size: 12px;
        color: #94a3b8;
      }
      .sp-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 12px;
        border-top: 1px solid #1e293b;
        background: #0b1120;
        font-size: 10.5px;
        color: #64748b;
      }
      .sp-kbd {
        background: #1e293b;
        color: #cbd5e1;
        border: 1px solid #334155;
        border-radius: 4px;
        padding: 0 4px;
        font-size: 10px;
      }
      .sp-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(2, 6, 23, 0.62);
        backdrop-filter: blur(2px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .sp-modal {
        width: 400px;
        max-width: 100%;
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid #334155;
        border-radius: 14px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
        overflow: hidden;
      }
      .sp-modal-head {
        padding: 14px 16px;
        background: #1e293b;
        border-bottom: 1px solid #334155;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .sp-modal-title {
        font-size: 14px;
        font-weight: 700;
      }
      .sp-modal-sub {
        font-size: 11px;
        color: #a5b4fc;
        margin-top: 2px;
      }
      .sp-modal-body {
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-height: 60vh;
        overflow-y: auto;
      }
      .sp-field label {
        display: block;
        font-size: 11.5px;
        font-weight: 600;
        color: #cbd5e1;
        margin-bottom: 4px;
      }
      .sp-field input {
        width: 100%;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid #334155;
        background: #020617;
        color: #f8fafc;
        font-size: 13px;
        outline: none;
      }
      .sp-field input:focus {
        border-color: #818cf8;
        box-shadow: 0 0 0 2px rgba(129, 140, 248, 0.25);
      }
      .sp-pro-note {
        font-size: 11.5px;
        background: rgba(99, 102, 241, 0.14);
        border: 1px solid rgba(129, 140, 248, 0.35);
        color: #c7d2fe;
        padding: 8px 10px;
        border-radius: 8px;
        line-height: 1.4;
      }
      .sp-pro-note a {
        color: #818cf8;
        font-weight: 700;
        text-decoration: underline;
      }
      .sp-modal-foot {
        padding: 12px 16px;
        border-top: 1px solid #1e293b;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .sp-btn {
        padding: 7px 14px;
        border-radius: 8px;
        border: 1px solid #334155;
        background: #1e293b;
        color: #e2e8f0;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .sp-btn-primary {
        background: #6366f1;
        border-color: #6366f1;
        color: #ffffff;
      }
      .sp-btn-primary:hover { background: #4f46e5; }
    `;

    paletteEl = document.createElement("div");
    paletteEl.className = "sp-palette";

    modalEl = document.createElement("div");
    modalEl.className = "sp-modal-backdrop";

    shadowRoot.appendChild(style);
    shadowRoot.appendChild(paletteEl);
    shadowRoot.appendChild(modalEl);
    (document.body || document.documentElement).appendChild(hostEl);
  }

  function detectTriggerContext(el) {
    if (!state.settings?.enabled) return null;
    const trigger = state.settings?.trigger || CONFIG.DEFAULT_TRIGGER;
    if (!trigger) return null;

    // Case 1: Standard INPUT / TEXTAREA
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      const pos = el.selectionStart;
      if (typeof pos !== "number") return null;
      const before = el.value.slice(0, pos);
      const triggerIdx = before.lastIndexOf(trigger);
      if (triggerIdx === -1) return null;

      // Require trigger at start of line or after whitespace (avoid triggering inside https://urls)
      if (triggerIdx > 0) {
        const prevChar = before[triggerIdx - 1];
        if (!/\s/.test(prevChar)) return null;
      }

      const query = before.slice(triggerIdx + trigger.length);
      if (/\s/.test(query) || query.length > 32) return null;

      return {
        el,
        type: "input",
        start: triggerIdx,
        end: pos,
        query
      };
    }

    // Case 2: ContentEditable (ChatGPT, Claude, Gemini, Gmail, Notion, Slack, LinkedIn)
    if (el.isContentEditable) {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount || !sel.isCollapsed) return null;
      const range = sel.getRangeAt(0);
      const node = range.startContainer;
      if (node.nodeType !== Node.TEXT_NODE) return null;

      const offset = range.startOffset;
      const before = (node.textContent || "").slice(0, offset);
      const triggerIdx = before.lastIndexOf(trigger);
      if (triggerIdx === -1) return null;

      if (triggerIdx > 0) {
        const prevChar = before[triggerIdx - 1];
        if (!/\s/.test(prevChar)) return null;
      }

      const query = before.slice(triggerIdx + trigger.length);
      if (/\s/.test(query) || query.length > 32) return null;

      return {
        el,
        type: "contenteditable",
        node,
        start: triggerIdx,
        end: offset,
        query
      };
    }

    return null;
  }

  function getCaretCoordinates(ctx) {
    // Try Range rect for contenteditable
    if (ctx.type === "contenteditable" && ctx.node) {
      try {
        const range = document.createRange();
        range.setStart(ctx.node, Math.max(0, ctx.start));
        range.setEnd(ctx.node, ctx.end);
        const rect = range.getBoundingClientRect();
        if (rect && (rect.width > 0 || rect.height > 0)) {
          return { left: rect.left, top: rect.bottom + 8, anchorTop: rect.top };
        }
      } catch (_e) {
        // Fallback to element rect
      }
    }

    // Fallback: position neatly relative to the active element
    const rect = ctx.el.getBoundingClientRect();
    return {
      left: Math.max(12, Math.min(rect.left + 8, window.innerWidth - 356)),
      top: rect.bottom + 6,
      anchorTop: rect.top
    };
  }

  function positionPalette(ctx) {
    const coords = getCaretCoordinates(ctx);
    const paletteWidth = 340;
    const estHeight = 310;

    let left = Math.max(12, Math.min(coords.left, window.innerWidth - paletteWidth - 12));
    let top = coords.top;

    // Flip above the input if near bottom of viewport (very common in ChatGPT/Claude/Gemini!)
    if (top + estHeight > window.innerHeight - 12) {
      top = Math.max(12, coords.anchorTop - estHeight - 8);
    }

    paletteEl.style.left = `${left}px`;
    paletteEl.style.top = `${top}px`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function filterPrompts(query) {
    const q = (query || "").trim().toLowerCase();
    if (!q) return [...state.prompts];
    return state.prompts.filter((p) => {
      return (
        (p.shortcut || "").toLowerCase().includes(q) ||
        (p.title || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        (p.body || "").toLowerCase().includes(q)
      );
    });
  }

  function renderPalette() {
    if (!paletteEl || !activeContext) return;
    const trigger = state.settings?.trigger || CONFIG.DEFAULT_TRIGGER;
    const q = activeContext.query || "";

    let itemsHtml = "";
    if (filteredPrompts.length === 0) {
      itemsHtml = `<div class="sp-empty">${tr("palNoMatch", { query: escapeHtml(trigger + q) })}</div>`;
    } else {
      itemsHtml = filteredPrompts
        .map((p, idx) => {
          const isActive = idx === activeIndex ? " active" : "";
          const preview = (p.body || "").replace(/\s+/g, " ").slice(0, 72);
          return `
            <div class="sp-item${isActive}" data-index="${idx}">
              <div class="sp-item-top">
                <span class="sp-title">${escapeHtml(p.title)}</span>
                <span class="sp-meta">
                  ${p.category ? `<span class="sp-cat">${escapeHtml(p.category)}</span>` : ""}
                  <span class="sp-slug">${escapeHtml(trigger + (p.shortcut || ""))}</span>
                </span>
              </div>
              <div class="sp-preview">${escapeHtml(preview)}</div>
            </div>
          `;
        })
        .join("");
    }

    paletteEl.innerHTML = `
      <div class="sp-header">
        <span class="sp-brand"><span class="sp-badge">//</span> SlashPrompt</span>
        <span class="sp-query">${escapeHtml(trigger + q)}</span>
      </div>
      <div class="sp-list">${itemsHtml}</div>
      <div class="sp-footer">
        <span>${tr("palNavHint")}</span>
        <span>${tr("palCloseHint")}</span>
      </div>
    `;

    paletteEl.querySelectorAll(".sp-item").forEach((itemEl) => {
      itemEl.addEventListener("mousedown", (ev) => {
        ev.preventDefault(); // Preserve focus in host editor
        const idx = Number(itemEl.getAttribute("data-index"));
        if (!Number.isNaN(idx) && filteredPrompts[idx]) {
          selectPrompt(filteredPrompts[idx]);
        }
      });
    });

    const activeEl = paletteEl.querySelector(".sp-item.active");
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }

  function openPalette(ctx) {
    ensureShadowUI();
    activeContext = ctx;
    filteredPrompts = filterPrompts(ctx.query);
    activeIndex = 0;
    isOpen = true;
    renderPalette();
    positionPalette(ctx);
    paletteEl.style.display = "block";
  }

  function closePalette() {
    isOpen = false;
    if (paletteEl) {
      paletteEl.style.display = "none";
    }
  }

  function parseVariables(body) {
    const regex = /\{\{\s*([a-zA-Z0-9_-]+)(?::([^}]*))?\s*\}\}/g;
    const customVars = [];
    const seen = new Set();
    let match;

    while ((match = regex.exec(body)) !== null) {
      const name = match[1];
      const defaultValue = match[2] || "";
      if (!BUILTIN_TOKENS.has(name.toLowerCase()) && !seen.has(name)) {
        seen.add(name);
        customVars.push({ name, defaultValue });
      }
    }
    return customVars;
  }

  async function resolveBuiltinTokens(text) {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const timeStr = now.toTimeString().slice(0, 5);
    let clipText = "";

    if (/\{\{\s*clipboard\s*\}\}/i.test(text) && navigator.clipboard?.readText) {
      try {
        clipText = await navigator.clipboard.readText();
      } catch (_e) {
        clipText = "";
      }
    }

    return text
      .replace(/\{\{\s*date\s*\}\}/gi, dateStr)
      .replace(/\{\{\s*time\s*\}\}/gi, timeStr)
      .replace(/\{\{\s*url\s*\}\}/gi, window.location.href)
      .replace(/\{\{\s*title\s*\}\}/gi, document.title)
      .replace(/\{\{\s*clipboard\s*\}\}/gi, clipText);
  }

  function applyCustomVariables(text, valuesMap) {
    return text.replace(/\{\{\s*([a-zA-Z0-9_-]+)(?::([^}]*))?\s*\}\}/g, (_m, name, defVal) => {
      if (BUILTIN_TOKENS.has(name.toLowerCase())) return _m;
      const val = valuesMap[name];
      return val !== undefined && val !== "" ? val : defVal || "";
    });
  }

  function insertTextIntoContext(ctx, textToInsert) {
    if (!ctx || !ctx.el) return;

    if (ctx.type === "input") {
      const el = ctx.el;
      el.focus();
      const currentVal = el.value;
      const nextVal = currentVal.slice(0, ctx.start) + textToInsert + currentVal.slice(ctx.end);
      const nextCursor = ctx.start + textToInsert.length;

      // Use native value setter so React / Vue controlled inputs detect changes reliably
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const nativeSetter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      if (nativeSetter) {
        nativeSetter.call(el, nextVal);
      } else {
        el.value = nextVal;
      }

      el.setSelectionRange(nextCursor, nextCursor);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }

    if (ctx.type === "contenteditable") {
      const el = ctx.el;
      el.focus();
      try {
        const sel = window.getSelection();
        if (ctx.node && ctx.node.nodeType === Node.TEXT_NODE) {
          const range = document.createRange();
          const maxLen = (ctx.node.textContent || "").length;
          range.setStart(ctx.node, Math.min(ctx.start, maxLen));
          range.setEnd(ctx.node, Math.min(ctx.end, maxLen));
          sel.removeAllRanges();
          sel.addRange(range);
        }

        // execCommand('insertText') integrates cleanly with ProseMirror (ChatGPT/Claude), Quill (Gemini), Gmail, Lexical
        const inserted = document.execCommand("insertText", false, textToInsert);
        if (!inserted && sel && sel.rangeCount) {
          const range = sel.getRangeAt(0);
          range.deleteContents();
          const textNode = document.createTextNode(textToInsert);
          range.insertNode(textNode);
          range.setStartAfter(textNode);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
          el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: textToInsert }));
        }
      } catch (_err) {
        // Safe fallback if editor mutated DOM while modal was open
        document.execCommand("insertText", false, textToInsert);
      }
    }
  }

  function openVariableModal(prompt, customVars, savedCtx) {
    ensureShadowUI();
    const isPro = Boolean(state.license?.isPro);
    const isStarterPreview = String(prompt.id || "").startsWith("starter-");
    const canFillVars = isPro || isStarterPreview;

    const fieldsHtml = customVars
      .map(
        (v, i) => `
        <div class="sp-field">
          <label for="sp-var-${i}">${escapeHtml(v.name)}</label>
          <input id="sp-var-${i}" data-var="${escapeHtml(v.name)}" type="text" value="${escapeHtml(v.defaultValue)}" placeholder="${escapeHtml(tr("modalPlaceholder", { name: v.name }))}" ${canFillVars ? "" : "disabled"} />
        </div>
      `
      )
      .join("");

    const proBanner = !isPro
      ? isStarterPreview
        ? `<div class="sp-pro-note">${tr("modalProPreview", { url: escapeHtml(CONFIG.GUMROAD_CHECKOUT_URL), price: escapeHtml(tr("priceLabel")) })}</div>`
        : `<div class="sp-pro-note">${tr("modalProLocked", { url: escapeHtml(CONFIG.GUMROAD_CHECKOUT_URL), price: escapeHtml(tr("priceLabel")) })}</div>`
      : "";

    modalEl.innerHTML = `
      <div class="sp-modal" role="dialog" aria-modal="true">
        <div class="sp-modal-head">
          <div>
            <div class="sp-modal-title">${escapeHtml(prompt.title)}</div>
            <div class="sp-modal-sub">${escapeHtml(tr("modalSub"))}</div>
          </div>
        </div>
        <form class="sp-var-form">
          <div class="sp-modal-body">
            ${fieldsHtml}
            ${proBanner}
          </div>
          <div class="sp-modal-foot">
            <button type="button" class="sp-btn sp-cancel">${escapeHtml(tr("btnCancel"))}</button>
            <button type="submit" class="sp-btn sp-btn-primary">${escapeHtml(canFillVars ? tr("modalInsert") : tr("modalInsertRaw"))}</button>
          </div>
        </form>
      </div>
    `;

    modalEl.style.display = "flex";

    const closeModal = () => {
      modalEl.style.display = "none";
      modalEl.innerHTML = "";
      savedCtx?.el?.focus();
    };

    const form = modalEl.querySelector(".sp-var-form");
    const cancelBtn = modalEl.querySelector(".sp-cancel");
    cancelBtn.addEventListener("click", closeModal);
    modalEl.addEventListener("mousedown", (e) => {
      if (e.target === modalEl) closeModal();
    });

    const firstInput = modalEl.querySelector("input:not([disabled])");
    if (firstInput) {
      setTimeout(() => {
        firstInput.focus();
        firstInput.select();
      }, 20);
    }

    const onKey = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        window.removeEventListener("keydown", onKey, true);
        closeModal();
      }
    };
    window.addEventListener("keydown", onKey, true);

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      window.removeEventListener("keydown", onKey, true);
      let finalText = prompt.body || "";
      if (canFillVars) {
        const values = {};
        modalEl.querySelectorAll("input[data-var]").forEach((inp) => {
          values[inp.getAttribute("data-var")] = inp.value;
        });
        finalText = applyCustomVariables(finalText, values);
      }
      finalText = await resolveBuiltinTokens(finalText);
      modalEl.style.display = "none";
      modalEl.innerHTML = "";
      insertTextIntoContext(savedCtx, finalText);
    });
  }

  async function selectPrompt(prompt) {
    const savedCtx = activeContext;
    closePalette();
    if (!prompt || !savedCtx) return;

    const customVars = parseVariables(prompt.body || "");
    if (customVars.length > 0) {
      openVariableModal(prompt, customVars, savedCtx);
      return;
    }

    const finalText = await resolveBuiltinTokens(prompt.body || "");
    insertTextIntoContext(savedCtx, finalText);
  }

  // Listen for typing in any input/textarea/contenteditable
  document.addEventListener(
    "input",
    (ev) => {
      const target = ev.target;
      if (!isEditableElement(target)) return;
      const ctx = detectTriggerContext(target);
      if (ctx) {
        openPalette(ctx);
      } else if (isOpen) {
        closePalette();
      }
    },
    true
  );

  // Keyboard navigation while palette is open + Alt+Shift+P manual trigger
  document.addEventListener(
    "keydown",
    (ev) => {
      if (ev.altKey && ev.shiftKey && ev.key.toLowerCase() === "p") {
        const active = document.activeElement;
        if (isEditableElement(active)) {
          ev.preventDefault();
          if (active.tagName === "TEXTAREA" || active.tagName === "INPUT") {
            const pos = active.selectionStart ?? active.value.length;
            openPalette({ el: active, type: "input", start: pos, end: pos, query: "" });
          } else if (active.isContentEditable) {
            const sel = window.getSelection();
            const r = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
            if (r && r.startContainer.nodeType === Node.TEXT_NODE) {
              openPalette({
                el: active,
                type: "contenteditable",
                node: r.startContainer,
                start: r.startOffset,
                end: r.startOffset,
                query: ""
              });
            } else {
              openPalette({
                el: active,
                type: "contenteditable",
                node: null,
                start: 0,
                end: 0,
                query: ""
              });
            }
          }
        }
        return;
      }

      if (!isOpen) return;

      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        ev.stopPropagation();
        if (filteredPrompts.length > 0) {
          activeIndex = (activeIndex + 1) % filteredPrompts.length;
          renderPalette();
        }
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        ev.stopPropagation();
        if (filteredPrompts.length > 0) {
          activeIndex = (activeIndex - 1 + filteredPrompts.length) % filteredPrompts.length;
          renderPalette();
        }
      } else if (ev.key === "Enter" || ev.key === "Tab") {
        if (filteredPrompts.length > 0) {
          ev.preventDefault();
          ev.stopPropagation();
          selectPrompt(filteredPrompts[activeIndex]);
        } else {
          closePalette();
        }
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closePalette();
      }
    },
    true
  );

  // Close palette on outside clicks
  document.addEventListener(
    "mousedown",
    (ev) => {
      if (!isOpen) return;
      if (hostEl && ev.target === hostEl) return;
      closePalette();
    },
    true
  );
})();
