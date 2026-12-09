// ===== Лаб 06: script.js =====

// 1. Theme товч: light / dark горим сэлгэх
const themeBtn = document.getElementById("theme-toggle");
const root = document.documentElement;

themeBtn.addEventListener("click", () => {
  const isDark = root.getAttribute("data-theme") === "dark";
  root.setAttribute("data-theme", isDark ? "light" : "dark");
  themeBtn.setAttribute("aria-pressed", String(!isDark));
  themeBtn.textContent = isDark ? "Харанхуй горим" : "Гэрэлтэй горим";
});

// 2. Flip товч: карт эргүүлэх
const flipBtn = document.getElementById("flip-btn");
const flipCard = document.getElementById("flip-card");

flipBtn.addEventListener("click", () => {
  const flipped = flipCard.classList.toggle("is-flipped");
  flipBtn.setAttribute("aria-pressed", String(flipped));
});
