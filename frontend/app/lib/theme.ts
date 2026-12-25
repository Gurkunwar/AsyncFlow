const KEY = "theme";
/** The browser's own bar takes the page colour: --canvas in app.css. */
const BAR = { dark: "#1e1f22", light: "#f2f3f5" };

/** Dark unless this browser chose light. The choice is an attribute on <html>, so CSS follows it without React. */
export function switchTheme() {
  const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR[theme]);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Storage is blocked: the choice lasts until the page is closed.
  }
}

/** Runs in <head>, so a saved light theme never starts with a dark flash. */
export const themeScript = `try{if(localStorage.getItem("${KEY}")==="light"){document.documentElement.dataset.theme="light";document.querySelector('meta[name="theme-color"]').content="${BAR.light}"}}catch{}`;
