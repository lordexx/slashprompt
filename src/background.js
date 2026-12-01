// SlashPrompt Background Script (Compatible with Chrome/Edge Service Worker & Firefox MV3)
if (typeof importScripts === "function") {
  importScripts("config.js", "i18n.js");
}

const CONFIG = self.SLASHPROMPT_CONFIG;
const I18N = self.SLASHPROMPT_I18N;

const DEFAULT_SETTINGS = {
  trigger: CONFIG.DEFAULT_TRIGGER,
  syncEnabled: false,
  enabled: true,
  language: "auto"
};

function getStarterPrompts(langPref) {
  const lang = I18N ? I18N.detectLang(langPref) : "en";
  return lang === "es" ? CONFIG.STARTER_PROMPTS_ES : CONFIG.STARTER_PROMPTS;
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(["prompts", "settings", "license"]);
  const updates = {};

  const langPref = existing.settings?.language || "auto";
  if (!Array.isArray(existing.prompts)) {
    updates.prompts = getStarterPrompts(langPref);
  }
  if (!existing.settings) {
    updates.settings = DEFAULT_SETTINGS;
  }
  if (!existing.license) {
    updates.license = {
      isPro: false,
      key: "",
      email: "",
      verifiedAt: null
    };
  }

  if (Object.keys(updates).length > 0) {
    await chrome.storage.local.set(updates);
  }
});

const SYNC_CHUNK_SIZE = 5500; // Safely below Chrome's 8,192-byte QUOTA_BYTES_PER_ITEM

async function readSyncedPrompts() {
  const metaWrap = await chrome.storage.sync.get(["prompts_meta", "prompts"]);
  if (metaWrap.prompts_meta && Number.isInteger(metaWrap.prompts_meta.chunks)) {
    const count = metaWrap.prompts_meta.chunks;
    const keys = [];
    for (let i = 0; i < count; i++) keys.push(`prompts_chunk_${i}`);
    const data = await chrome.storage.sync.get(keys);
    let joined = "";
    for (let i = 0; i < count; i++) {
      if (typeof data[`prompts_chunk_${i}`] !== "string") return null;
      joined += data[`prompts_chunk_${i}`];
    }
    const parsed = JSON.parse(joined);
    return Array.isArray(parsed) ? parsed : null;
  }
  if (Array.isArray(metaWrap.prompts) && metaWrap.prompts.length > 0) {
    return metaWrap.prompts;
  }
  return null;
}

async function writeSyncedPrompts(prompts) {
  const serialized = JSON.stringify(prompts);
  const chunks = [];
  for (let i = 0; i < serialized.length; i += SYNC_CHUNK_SIZE) {
    chunks.push(serialized.slice(i, i + SYNC_CHUNK_SIZE));
  }
  const prevMeta = await chrome.storage.sync.get(["prompts_meta"]);
  const oldCount = Number(prevMeta.prompts_meta?.chunks || 0);

  const payload = { prompts_meta: { chunks: chunks.length, updatedAt: Date.now() } };
  chunks.forEach((c, idx) => {
    payload[`prompts_chunk_${idx}`] = c;
  });

  await chrome.storage.sync.set(payload);

  const staleKeys = ["prompts"];
  for (let i = chunks.length; i < oldCount; i++) {
    staleKeys.push(`prompts_chunk_${i}`);
  }
  await chrome.storage.sync.remove(staleKeys);
}

async function getFullState() {
  const local = await chrome.storage.local.get(["prompts", "settings", "license"]);
  const settings = { ...DEFAULT_SETTINGS, ...(local.settings || {}) };
  const license = local.license || { isPro: false, key: "", email: "", verifiedAt: null };
  let prompts = Array.isArray(local.prompts) ? local.prompts : getStarterPrompts(settings.language);

  if (license.isPro && settings.syncEnabled) {
    try {
      const synced = await readSyncedPrompts();
      if (Array.isArray(synced) && synced.length > 0) {
        prompts = synced;
      }
    } catch (_err) {
      // Fallback safely to local storage
    }
  }

  return { prompts, settings, license };
}

async function savePrompts(prompts) {
  const local = await chrome.storage.local.get(["settings", "license"]);
  const isPro = Boolean(local.license?.isPro);
  const syncEnabled = Boolean(local.settings?.syncEnabled);

  if (!isPro && prompts.length > CONFIG.FREE_PROMPT_LIMIT) {
    return {
      ok: false,
      error: `Free plan supports up to ${CONFIG.FREE_PROMPT_LIMIT} prompts.`
    };
  }

  await chrome.storage.local.set({ prompts });

  if (isPro && syncEnabled) {
    try {
      await writeSyncedPrompts(prompts);
    } catch (_err) {
      return { ok: true, warning: "Saved locally (browser sync quota exceeded)." };
    }
  }

  return { ok: true };
}

async function verifyGumroadLicense(licenseKey) {
  const cleanKey = (licenseKey || "").trim();
  if (!cleanKey) {
    return { ok: false, error: "Please enter a license key / Ingresa una clave de licencia." };
  }

  if (!CONFIG.GUMROAD_PRODUCT_ID || CONFIG.GUMROAD_PRODUCT_ID.startsWith("REPLACE_")) {
    if (cleanKey === "DEV-TEST-PRO") {
      const license = {
        isPro: true,
        key: cleanKey,
        email: "local-dev@test",
        verifiedAt: Date.now()
      };
      await chrome.storage.local.set({ license });
      return { ok: true, license, note: "Pro activado en modo de prueba local." };
    }
    return {
      ok: false,
      error: "Gumroad Product ID aún no configurado en src/config.js (usa DEV-TEST-PRO para probar)."
    };
  }

  try {
    const response = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: CONFIG.GUMROAD_PRODUCT_ID,
        license_key: cleanKey,
        increment_uses_count: "true"
      })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      return { ok: false, error: data.message || "Invalid license key." };
    }

    const purchase = data.purchase || {};
    if (purchase.refunded || purchase.chargebacked) {
      return { ok: false, error: "This license key has been refunded or disputed." };
    }

    const license = {
      isPro: true,
      key: cleanKey,
      email: purchase.email || "",
      verifiedAt: Date.now()
    };

    await chrome.storage.local.set({ license });
    return { ok: true, license };
  } catch (_err) {
    return { ok: false, error: "Network error while verifying license. Please try again." };
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    switch (message?.type) {
      case "GET_STATE": {
        const state = await getFullState();
        sendResponse({ ok: true, ...state });
        break;
      }
      case "SAVE_PROMPTS": {
        const res = await savePrompts(message.prompts || []);
        sendResponse(res);
        break;
      }
      case "SAVE_SETTINGS": {
        const local = await chrome.storage.local.get(["settings", "license", "prompts"]);
        const isPro = Boolean(local.license?.isPro);
        const nextSettings = { ...DEFAULT_SETTINGS, ...(local.settings || {}), ...(message.settings || {}) };

        if (!isPro) {
          nextSettings.trigger = CONFIG.DEFAULT_TRIGGER;
          nextSettings.syncEnabled = false;
        }

        await chrome.storage.local.set({ settings: nextSettings });

        if (isPro && nextSettings.syncEnabled && Array.isArray(local.prompts)) {
          try {
            await writeSyncedPrompts(local.prompts);
          } catch (_e) {
            // Ignore sync quota warning
          }
        }
        sendResponse({ ok: true, settings: nextSettings });
        break;
      }
      case "VERIFY_LICENSE": {
        const res = await verifyGumroadLicense(message.licenseKey);
        sendResponse(res);
        break;
      }
      case "DEACTIVATE_LICENSE": {
        const license = { isPro: false, key: "", email: "", verifiedAt: null };
        await chrome.storage.local.set({ license });
        sendResponse({ ok: true, license });
        break;
      }
      case "RESET_STARTERS": {
        const local = await chrome.storage.local.get(["settings"]);
        const starters = getStarterPrompts(local.settings?.language || "auto");
        await chrome.storage.local.set({ prompts: starters });
        sendResponse({ ok: true, prompts: starters });
        break;
      }
      default:
        sendResponse({ ok: false, error: "Unknown message type." });
    }
  })();

  return true;
});
