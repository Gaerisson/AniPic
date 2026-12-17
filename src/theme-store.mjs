export const themes = ["sage", "linen", "spa", "night", "amber", "forest"];
export const darkThemes = ["night", "amber", "forest"];
// Theme-color of the browser bar, the canvas of each theme.
export const themeCanvas = {
  sage: "#f5f5f4",
  linen: "#f6f1e9",
  spa: "#fff8f0",
  night: "#121315",
  amber: "#18130e",
  forest: "#0f1714",
};
export function themeScheme(theme) {
  return darkThemes.includes(theme) ? "dark" : "light";
}
export function browserTheme(storage) {
  try {
    const value = (storage ?? globalThis.localStorage)?.getItem("anipic-theme");
    return themes.includes(value) ? value : null;
  } catch {
    return null;
  }
}
export function rememberTheme(value, storage) {
  if (!themes.includes(value)) return false;
  try {
    (storage ?? globalThis.localStorage)?.setItem("anipic-theme", value);
    return true;
  } catch {
    return false;
  }
}
// Themes with their own accent use it while the admin keeps the default.
export const DEFAULT_ACCENT = "#f4ab70";
const ownAccent = { forest: "#7fcf9f", linen: "#2f6b55" };
export function themeAccent(theme, setting) {
  return (!setting || setting.toLowerCase() === DEFAULT_ACCENT) &&
    ownAccent[theme]
    ? ownAccent[theme]
    : setting || DEFAULT_ACCENT;
}
