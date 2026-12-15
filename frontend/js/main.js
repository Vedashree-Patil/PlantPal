(() => {
  const root = document.documentElement;
  const themeToggle = document.querySelector(".theme-toggle");
  const sidebar = document.querySelector(".sidebar");
  const menuToggle = document.querySelector(".menu-toggle");
  const closeMenu = () => {
    document.body.classList.remove("menu-open");
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation menu");
  };

  try {
    if (localStorage.getItem("plantpal-theme") === "dark") {
      root.dataset.theme = "dark";
    }
  } catch (error) {
    console.warn("PlantPal could not read the saved theme preference.", error);
  }

  const updateThemeButton = () => {
    const darkMode = root.dataset.theme === "dark";
    const icon = themeToggle?.querySelector("i");
    themeToggle?.setAttribute("aria-label", darkMode ? "Switch to light mode" : "Switch to dark mode");
    if (icon) {
      icon.classList.toggle("fa-moon", !darkMode);
      icon.classList.toggle("fa-sun", darkMode);
      icon.classList.toggle("fa-regular", !darkMode);
      icon.classList.toggle("fa-solid", darkMode);
    }
  };

  updateThemeButton();
  themeToggle?.addEventListener("click", () => {
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    if (nextTheme === "light") {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = nextTheme;
    }
    updateThemeButton();
    try {
      localStorage.setItem("plantpal-theme", nextTheme);
    } catch (error) {
      console.warn("PlantPal could not save the theme preference.", error);
    }
  });

  menuToggle?.addEventListener("click", () => {
    const isOpen = document.body.classList.toggle("menu-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
  });
  document.querySelector("[data-sidebar-close]")?.addEventListener("click", closeMenu);
  sidebar?.querySelectorAll(".nav-link").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  const recentList = document.querySelector("#recent-list");
  if (recentList) {
    try {
      const history = JSON.parse(localStorage.getItem("plantpal-history") || "[]");
      if (Array.isArray(history) && history.length > 0) {
        recentList.replaceChildren();
        history.slice(0, 3).forEach((entry) => {
          if (!entry || typeof entry.label !== "string" || typeof entry.image !== "string") return;
          const item = document.createElement("article");
          item.className = "recent-item";
          const image = document.createElement("img");
          image.src = entry.image;
          image.alt = `Leaf photo for ${entry.label}`;
          const details = document.createElement("div");
          details.className = "recent-details";
          const label = document.createElement("span");
          label.className = "recent-name";
          label.textContent = entry.label;
          const date = document.createElement("span");
          date.className = "recent-date";
          const parsedDate = new Date(entry.date);
          date.textContent = Number.isNaN(parsedDate.getTime()) ? "Recently checked" : parsedDate.toLocaleDateString(undefined, { month: "short", day: "numeric" });
          details.append(label, date);
          const status = document.createElement("span");
          const healthy = entry.label.toLowerCase().includes("healthy");
          status.className = healthy ? "health-dot" : "health-dot dot-warning";
          status.setAttribute("aria-label", healthy ? "Healthy" : "Needs attention");
          item.append(image, details, status);
          recentList.append(item);
        });
      }
    } catch (error) {
      console.warn("PlantPal could not load recent plant checks.", error);
    }
  }

  const contactForm = document.querySelector("#contact-form");
  contactForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = document.querySelector("#contact-status");
    if (!contactForm.reportValidity()) {
      status.textContent = "Please check your details and try again.";
      status.className = "form-message contact-status error";
      return;
    }
    status.textContent = "Thanks for your note! It's been received in this demo.";
    status.className = "form-message contact-status success";
    contactForm.reset();
  });
})();
