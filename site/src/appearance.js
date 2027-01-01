// Included in the document head before CSS, even on pages without React.
(() => {
  const key = "opac-appearance";
  const device = matchMedia("(prefers-color-scheme: light)");
  let mode = "dark";
  function apply() {
    document.documentElement.dataset.theme =
      mode === "system" ? (device.matches ? "light" : "dark") : mode;
    const radio = document.querySelector(
      'input[name="appearance"][value="' + mode + '"]',
    );
    if (radio) radio.checked = true;
  }
  function restore() {
    try {
      const saved = localStorage.getItem(key);
      mode = saved === "light" || saved === "system" ? saved : "dark";
    } catch {
      // Keep the in-page choice when browser storage is unavailable.
    }
    apply();
  }
  restore();
  document.addEventListener("DOMContentLoaded", apply);
  addEventListener("pageshow", restore);
  addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) restore();
  });
  device.addEventListener("change", apply);
  document.addEventListener("change", ({ target }) => {
    if (!(target instanceof HTMLInputElement) || target.name !== "appearance")
      return;
    mode = target.value;
    apply();
    try {
      localStorage.setItem(key, mode);
    } catch {
      // Switching still works for this page.
    }
  });
})();
