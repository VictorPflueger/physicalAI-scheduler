// The user's Anthropic API key, in this module's memory only (Vici: Nothing is kept).
// The key lives in one variable, is shown masked, is never logged, stored or exported, and is only ever
// attached to requests to api.anthropic.com (see anthropic.js). A reload or a closed tab forgets it.
// Version 1.4.0 kept it in sessionStorage; 3.0.0 holds it here, because Vici 2.0 lets no prototype keep
// what a person entered in the browser's storage.

const KEY_PATTERN = /^sk-ant-[A-Za-z0-9_-]{20,}$/;
let held = null;

export function getKey() {
  return held;
}

export function hasKey() {
  return !!held;
}

export function setKey(raw) {
  held = String(raw || "").trim() || null;
  return held || "";
}

export function forgetKey() {
  held = null;
}

/** Format check only; the real check is a free GET /v1/models call. */
export function looksLikeKey(raw) {
  return KEY_PATTERN.test(String(raw || "").trim());
}

/** Masked representation for display, e.g. "sk-ant-…9fQx". */
export function maskKey(key = getKey()) {
  if (!key) return "";
  return `${key.slice(0, 7)}…${key.slice(-4)}`;
}

/** Removes anything that looks like an Anthropic key from a string (defence in depth for logs/exports). */
export function redactSecrets(text) {
  return String(text).replace(/sk-ant-[A-Za-z0-9_-]{8,}/g, "sk-ant-[REDACTED]");
}
