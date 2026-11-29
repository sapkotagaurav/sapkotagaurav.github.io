/* Decides which interface to show. Add ?ui=desktop or ?ui=mobile to preview either one. */
(function () {
  const root = document.documentElement;
  const forced = new URLSearchParams(location.search).get("ui");
  const uaMobile = navigator.userAgentData
    ? navigator.userAgentData.mobile
    : /Android|iPhone|iPod|Windows Phone/i.test(navigator.userAgent);
  const touchOnly = matchMedia("(hover: none) and (pointer: coarse)").matches;

  root.dataset.shell =
    forced === "desktop" || forced === "mobile" ? forced : uaMobile || touchOnly ? "mobile" : "desktop";

  let theme = null;
  try { theme = localStorage.getItem("theme"); } catch (e) { /* storage blocked */ }
  root.dataset.theme = theme === "light" ? "light" : "dark";

  const font = document.createElement("link");
  font.rel = "stylesheet";
  font.href =
    "https://fonts.googleapis.com/css2?" +
    (root.dataset.shell === "mobile" ? "family=Roboto:wght@400;500;700&family=Roboto+Mono" : "family=Ubuntu:wght@400;500;700&family=Ubuntu+Mono") +
    "&display=swap";
  document.head.appendChild(font);
})();
