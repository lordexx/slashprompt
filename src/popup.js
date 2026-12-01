// SlashPrompt Popup Controller (Bilingual ES / EN)
(function () {
  const CONFIG = window.SLASHPROMPT_CONFIG;
  const I18N = window.SLASHPROMPT_I18N;

  let state = {
    prompts: [],
    settings: { trigger: CONFIG.DEFAULT_TRIGGER, enabled: true, syncEnabled: false, language: "auto" },
    license: { isPro: false, key: "", email: "" }
  };

  function tr(key, vars) {
    return I18N ? I18N.t(key, state.settings?.language || "auto", vars) : key;
  }

  // Elements
  const tabs = document.querySelectorAll(".tab");
  const panels = document.querySelectorAll(".panel");
  const planBadge = document.getElementById("planBadge");
  const statusSubtitle = document.getElementById("statusSubtitle");
  const searchInput = document.getElementById("searchInput");
  const newPromptBtn = document.getElementById("newPromptBtn");
  const usageText = document.getElementById("usageText");
  const usageUpgradeBtn = document.getElementById("usageUpgradeBtn");
  const promptList = document.getElementById("promptList");

  const promptForm = document.getElementById("promptForm");
  const editorTitle = document.getElementById("editorTitle");
  const editId = document.getElementById("editId");
  const pTitle = document.getElementById("pTitle");
  const pShortcut = document.getElementById("pShortcut");
  const pCategory = document.getElementById("pCategory");
  const pBody = document.getElementById("pBody");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const cancelEditBtn2 = document.getElementById("cancelEditBtn2");

  const enabledToggle = document.getElementById("enabledToggle");
  const langSelect = document.getElementById("langSelect");
  const triggerSelect = document.getElementById("triggerSelect");
  const syncToggle = document.getElementById("syncToggle");
  const exportBtn = document.getElementById("exportBtn");
  const importBtn = document.getElementById("importBtn");
  const importFile = document.getElementById("importFile");
  const resetBtn = document.getElementById("resetBtn");

  const checkoutLink = document.getElementById("checkoutLink");
  const proHeroCard = document.getElementById("proHeroCard");
  const licenseActiveCard = document.getElementById("licenseActiveCard");
  const licenseDetails = document.getElementById("licenseDetails");
  const licenseFormCard = document.getElementById("licenseFormCard");
  const licenseInput = document.getElementById("licenseInput");
  const activateBtn = document.getElementById("activateBtn");
  const deactivateBtn = document.getElementById("deactivateBtn");
  const licenseMessage = document.getElementById("licenseMessage");
  const toastEl = document.getElementById("toast");

  checkoutLink.href = CONFIG.GUMROAD_CHECKOUT_URL;

  function applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = tr(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      el.innerHTML = tr(el.getAttribute("data-i18n-html"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", tr(el.getAttribute("data-i18n-placeholder")));
    });
    const varTokenBtn = document.getElementById("varTokenBtn");
    if (varTokenBtn && I18N) {
      const lang = I18N.detectLang(state.settings?.language || "auto");
      varTokenBtn.dataset.token = lang === "es" ? "{{tema}}" : "{{topic}}";
    }
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.add("hidden"), 2200);
  }

  function switchTab(tabName) {
    tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === tabName));
    panels.forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
  }

  tabs.forEach((t) => t.addEventListener("click", () => switchTab(t.dataset.tab)));
  usageUpgradeBtn.addEventListener("click", () => switchTab("pro"));

  function sendMessage(payload) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(payload, (res) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          resolve(res || { ok: false });
        }
      });
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function refreshState() {
    const res = await sendMessage({ type: "GET_STATE" });
    if (!res.ok) return;
    state.prompts = res.prompts || [];
    state.settings = res.settings || state.settings;
    state.license = res.license || { isPro: false };
    renderAll();
  }

  function renderAll() {
    applyTranslations();

    const isPro = Boolean(state.license?.isPro);
    const trigger = state.settings?.trigger || CONFIG.DEFAULT_TRIGGER;

    planBadge.textContent = isPro ? tr("planPro") : tr("planFree");
    planBadge.classList.toggle("pro", isPro);
    statusSubtitle.textContent = state.settings.enabled
      ? tr("subtitleEnabled", { trigger })
      : tr("subtitlePaused");

    usageText.textContent = isPro
      ? tr("usagePro", { count: state.prompts.length })
      : tr("usageFree", { count: state.prompts.length, limit: CONFIG.FREE_PROMPT_LIMIT });
    usageUpgradeBtn.classList.toggle("hidden", isPro);

    // Settings
    enabledToggle.checked = Boolean(state.settings.enabled);
    langSelect.value = state.settings.language || "auto";
    triggerSelect.value = trigger;
    syncToggle.checked = Boolean(state.settings.syncEnabled);

    // Pro tab
    proHeroCard.style.display = isPro ? "none" : "block";
    licenseActiveCard.style.display = isPro ? "block" : "none";
    licenseFormCard.style.display = isPro ? "none" : "block";
    if (isPro) {
      licenseDetails.textContent = state.license.email
        ? tr("licActiveEmail", { email: state.license.email })
        : tr("licActiveGeneric");
    }

    renderPrompts();
  }

  function renderPrompts() {
    const q = (searchInput.value || "").trim().toLowerCase();
    const trigger = state.settings?.trigger || CONFIG.DEFAULT_TRIGGER;

    const list = state.prompts.filter((p) => {
      if (!q) return true;
      return (
        (p.title || "").toLowerCase().includes(q) ||
        (p.shortcut || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        (p.body || "").toLowerCase().includes(q)
      );
    });

    if (list.length === 0) {
      promptList.innerHTML = `<div class="empty-state">${tr("emptyPrompts")}</div>`;
      return;
    }

    promptList.innerHTML = list
      .map(
        (p) => `
      <div class="prompt-card" data-id="${escapeHtml(p.id)}">
        <div class="prompt-top">
          <div class="prompt-title">${escapeHtml(p.title)}</div>
          <div class="prompt-badges">
            ${p.category ? `<span class="cat-badge">${escapeHtml(p.category)}</span>` : ""}
            <span class="slug-badge">${escapeHtml(trigger + (p.shortcut || ""))}</span>
          </div>
        </div>
        <div class="prompt-preview">${escapeHtml(p.body)}</div>
        <div class="prompt-actions">
          <button class="mini-btn copy-btn">${escapeHtml(tr("btnCopy"))}</button>
          <button class="mini-btn edit-btn">${escapeHtml(tr("btnEdit"))}</button>
          <button class="mini-btn del del-btn">${escapeHtml(tr("btnDelete"))}</button>
        </div>
      </div>
    `
      )
      .join("");

    promptList.querySelectorAll(".prompt-card").forEach((card) => {
      const id = card.dataset.id;
      const item = state.prompts.find((p) => p.id === id);
      if (!item) return;

      card.querySelector(".copy-btn").addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(item.body || "");
          showToast(tr("toastCopied"));
        } catch (_e) {
          showToast(tr("toastCopyFail"));
        }
      });

      card.querySelector(".edit-btn").addEventListener("click", () => openEditor(item));

      card.querySelector(".del-btn").addEventListener("click", async () => {
        const next = state.prompts.filter((p) => p.id !== id);
        const res = await sendMessage({ type: "SAVE_PROMPTS", prompts: next });
        if (res.ok) {
          state.prompts = next;
          renderAll();
          showToast(tr("toastDeleted"));
        }
      });
    });
  }

  function openEditor(prompt) {
    const isPro = Boolean(state.license?.isPro);
    if (!prompt && !isPro && state.prompts.length >= CONFIG.FREE_PROMPT_LIMIT) {
      showToast(tr("toastLimit", { limit: CONFIG.FREE_PROMPT_LIMIT }));
      switchTab("pro");
      return;
    }

    editorTitle.textContent = prompt ? tr("editorEdit") : tr("editorNew");
    editId.value = prompt ? prompt.id : "";
    pTitle.value = prompt ? prompt.title : "";
    pShortcut.value = prompt ? prompt.shortcut : "";
    pCategory.value = prompt ? prompt.category || "" : "";
    pBody.value = prompt ? prompt.body : "";
    promptForm.classList.remove("hidden");
    pTitle.focus();
  }

  function closeEditor() {
    promptForm.classList.add("hidden");
    promptForm.reset();
    editId.value = "";
  }

  newPromptBtn.addEventListener("click", () => openEditor(null));
  cancelEditBtn.addEventListener("click", closeEditor);
  cancelEditBtn2.addEventListener("click", closeEditor);
  searchInput.addEventListener("input", renderPrompts);

  document.querySelectorAll(".token-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const token = btn.dataset.token;
      const start = pBody.selectionStart ?? pBody.value.length;
      const end = pBody.selectionEnd ?? pBody.value.length;
      pBody.value = pBody.value.slice(0, start) + token + pBody.value.slice(end);
      pBody.focus();
      pBody.setSelectionRange(start + token.length, start + token.length);
    });
  });

  promptForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const id = editId.value;
    const title = pTitle.value.trim();
    const shortcut = pShortcut.value.trim().replace(/\s+/g, "-").toLowerCase();
    const category = pCategory.value.trim();
    const body = pBody.value;

    if (!title || !shortcut || !body.trim()) return;

    let nextPrompts;
    if (id) {
      nextPrompts = state.prompts.map((p) =>
        p.id === id ? { ...p, title, shortcut, category, body, updatedAt: Date.now() } : p
      );
    } else {
      const newItem = {
        id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        shortcut,
        category,
        body,
        createdAt: Date.now()
      };
      nextPrompts = [newItem, ...state.prompts];
    }

    const res = await sendMessage({ type: "SAVE_PROMPTS", prompts: nextPrompts });
    if (!res.ok) {
      showToast(res.error || "Error");
      return;
    }

    state.prompts = nextPrompts;
    closeEditor();
    renderAll();
    showToast(id ? tr("toastUpdated") : tr("toastSaved"));
  });

  enabledToggle.addEventListener("change", async () => {
    const res = await sendMessage({
      type: "SAVE_SETTINGS",
      settings: { enabled: enabledToggle.checked }
    });
    if (res.ok) {
      state.settings = res.settings;
      renderAll();
      showToast(enabledToggle.checked ? tr("toastEnabled") : tr("toastPaused"));
    }
  });

  langSelect.addEventListener("change", async () => {
    const res = await sendMessage({
      type: "SAVE_SETTINGS",
      settings: { language: langSelect.value }
    });
    if (res.ok) {
      state.settings = res.settings;
      renderAll();
      showToast(tr("toastLangSaved"));
    }
  });

  triggerSelect.addEventListener("change", async () => {
    if (!state.license?.isPro) {
      triggerSelect.value = CONFIG.DEFAULT_TRIGGER;
      showToast(tr("toastTriggerPro"));
      switchTab("pro");
      return;
    }
    const res = await sendMessage({
      type: "SAVE_SETTINGS",
      settings: { trigger: triggerSelect.value }
    });
    if (res.ok) {
      state.settings = res.settings;
      renderAll();
      showToast(tr("toastTriggerSet", { trigger: triggerSelect.value }));
    }
  });

  syncToggle.addEventListener("change", async () => {
    if (!state.license?.isPro) {
      syncToggle.checked = false;
      showToast(tr("toastSyncPro"));
      switchTab("pro");
      return;
    }
    const res = await sendMessage({
      type: "SAVE_SETTINGS",
      settings: { syncEnabled: syncToggle.checked }
    });
    if (res.ok) {
      state.settings = res.settings;
      renderAll();
      showToast(syncToggle.checked ? tr("toastSyncOn") : tr("toastSyncOff"));
    }
  });

  exportBtn.addEventListener("click", () => {
    if (!state.license?.isPro) {
      showToast(tr("toastExportPro"));
      switchTab("pro");
      return;
    }
    const payload = JSON.stringify({ app: "SlashPrompt", version: CONFIG.VERSION, prompts: state.prompts }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `slashprompt-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(tr("toastExported"));
  });

  importBtn.addEventListener("click", () => {
    if (!state.license?.isPro) {
      showToast(tr("toastImportPro"));
      switchTab("pro");
      return;
    }
    importFile.click();
  });

  importFile.addEventListener("change", async () => {
    const file = importFile.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const incoming = Array.isArray(parsed) ? parsed : parsed.prompts;
      if (!Array.isArray(incoming)) throw new Error("Invalid format");

      const cleaned = incoming
        .filter((p) => p && typeof p.title === "string" && typeof p.body === "string")
        .map((p, idx) => ({
          id: p.id || `imp-${Date.now()}-${idx}`,
          title: p.title.slice(0, 100),
          shortcut: String(p.shortcut || `p${idx + 1}`).replace(/\s+/g, "-").toLowerCase(),
          category: String(p.category || ""),
          body: p.body,
          createdAt: p.createdAt || Date.now()
        }));

      if (cleaned.length === 0) throw new Error("Empty");

      const merged = [...cleaned, ...state.prompts];
      const res = await sendMessage({ type: "SAVE_PROMPTS", prompts: merged });
      if (res.ok) {
        state.prompts = merged;
        renderAll();
        showToast(tr("toastImported", { count: cleaned.length }));
      }
    } catch (_e) {
      showToast(tr("toastInvalidJson"));
    } finally {
      importFile.value = "";
    }
  });

  resetBtn.addEventListener("click", async () => {
    const res = await sendMessage({ type: "RESET_STARTERS" });
    if (res.ok) {
      state.prompts = res.prompts;
      renderAll();
      showToast(tr("toastReset"));
    }
  });

  activateBtn.addEventListener("click", async () => {
    const key = licenseInput.value.trim();
    licenseMessage.textContent = tr("verifying");
    licenseMessage.className = "feedback";
    activateBtn.disabled = true;

    const res = await sendMessage({ type: "VERIFY_LICENSE", licenseKey: key });
    activateBtn.disabled = false;

    if (res.ok) {
      state.license = res.license;
      licenseInput.value = "";
      licenseMessage.textContent = res.note || tr("toastProUnlocked");
      licenseMessage.className = "feedback success";
      renderAll();
      showToast(tr("toastProUnlocked"));
    } else {
      licenseMessage.textContent = res.error || "Invalid license key.";
      licenseMessage.className = "feedback error";
    }
  });

  deactivateBtn.addEventListener("click", async () => {
    const res = await sendMessage({ type: "DEACTIVATE_LICENSE" });
    if (res.ok) {
      state.license = res.license;
      renderAll();
      showToast(tr("toastLicRemoved"));
    }
  });

  refreshState();
})();
