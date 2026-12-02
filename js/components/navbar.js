/**
 * AVERO — Navigation Component (Top Bar + Left-Side Slide Drawer + Mobile Quick Tabs)
 * By RaynTech
 */

import { APP_CONFIG } from "../config/app.config.js";
import { getStoredImage, IMAGE_SLOTS } from "../services/image-storage.service.js";
import { getUserProfile } from "../services/profile.service.js";
import { clearElement, createElement, qs, qsa } from "../utils/dom.js";
import { getInitials } from "../utils/helpers.js";

const NAV_ICONS = {
  home: "M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9.5z",
  workouts: "M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12",
  "edit-plan": "M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3zM13.5 6.5l3 3",
  activity: "M4 13h4l2.5-6 3.5 10 2.5-4H20",
  nutrition: "M12 20c4-4 7-8 7-12a7 7 0 0 0-14 0c0 4 3 8 7 12zm0-12v8",
  progress: "M4 19h16M7 16v-5M12 16V8M17 16v-8",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0",
  library: "M4 5h6v14H4zM14 5h6v14h-6z",
  stretching: "M12 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-6 7h12m-9 0l-2 9m8-9l2 9",
  recovery: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  builder: "M12 5v14M5 12h14",
  journal: "M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 4h6m-6 4h6m-6 4h4",
  history: "M12 8v5l3 2M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5M3.5 4v4.5H8",
  appearance: "M12 3a9 9 0 1 0 0 18 2 2 0 0 0 2-2v-1a2 2 0 0 1 2-2h1a4 4 0 0 0 4-4c0-5-4-9-9-9z",
  "completion-settings": "M12 3l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.2l5-.7z",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  backup: "M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2",
  welcome: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-11v6m0-9h.01",
  privacy: "M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z",
  terms: "M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 5h4m-4 4h6m-6 4h4"
};

const MOBILE_PRIMARY_IDS = ["home", "workouts", "activity", "nutrition", "progress"];

const DRAWER_SECTIONS = [
  {
    title: "Main",
    items: [
      { id: "home", label: "Home", hash: "#home" },
      { id: "workouts", label: "Workouts", hash: "#workouts" },
      { id: "edit-plan", label: "Edit Workout Plan", hash: "#edit-plan" },
      { id: "activity", label: "Activity & Steps", hash: "#activity" },
      { id: "nutrition", label: "Nutrition", hash: "#nutrition" },
      { id: "progress", label: "Progress", hash: "#progress" }
    ]
  },
  {
    title: "Training & Wellness",
    items: [
      { id: "library", label: "Exercise Library", hash: "#library" },
      { id: "stretching", label: "Stretching & Mobility", hash: "#stretching" },
      { id: "recovery", label: "Recovery Centre", hash: "#recovery" },
      { id: "builder", label: "Custom Builder", hash: "#builder" },
      { id: "journal", label: "Journal & Reviews", hash: "#journal" },
      { id: "history", label: "Workout History", hash: "#history" }
    ]
  },
  {
    title: "Account & App",
    items: [
      { id: "profile", label: "Profile & Preferences", hash: "#profile" },
      { id: "appearance", label: "Theme & Appearance", hash: "#appearance" },
      { id: "completion-settings", label: "Completion Experience", hash: "#completion-settings" },
      { id: "settings", label: "Settings & Reminders", hash: "#settings" },
      { id: "backup", label: "Backup & Export", hash: "#backup" },
      { id: "welcome", label: "Overview", hash: "#welcome" },
      { id: "privacy", label: "Privacy Policy", href: "./privacy/privacy-policy.html" },
      { id: "terms", label: "Terms of Service", href: "./privacy/terms-of-service.html" }
    ]
  }
];

let controlsBound = false;
let closeTimerId = null;

function createNavIcon(iconKey) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "nav-icon");

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", NAV_ICONS[iconKey] || NAV_ICONS.home);
  svg.append(path);
  return svg;
}

function lockBackgroundScroll(locked) {
  if (typeof document === "undefined") return;
  document.documentElement?.classList?.toggle("nav-drawer-open", locked);
  document.body?.classList?.toggle("nav-drawer-open", locked);
}

function getDrawerElements() {
  return {
    backdrop: qs("#nav-drawer-backdrop"),
    drawer: qs("#app-drawer"),
    toggleBtn: qs("#nav-drawer-toggle-btn"),
    closeBtn: qs("#nav-drawer-close-btn")
  };
}

export function syncDrawerProfileSummary() {
  const nameEl = qs("#nav-drawer-profile-name");
  const avatarEl = qs("#nav-drawer-avatar");
  const profile = getUserProfile();
  const displayName = profile?.name || "AVERO Athlete";

  if (nameEl) {
    nameEl.textContent = displayName;
  }

  if (avatarEl) {
    clearElement(avatarEl);
    avatarEl.textContent = getInitials(displayName);
    getStoredImage(IMAGE_SLOTS.PROFILE_AVATAR).then((imgUrl) => {
      if (imgUrl && avatarEl.isConnected) {
        clearElement(avatarEl);
        avatarEl.append(createElement("img", { attrs: { src: imgUrl, alt: "" } }));
      }
    });
  }
}

export function closeNavDrawer({ immediate = false, restoreFocus = false } = {}) {
  if (closeTimerId !== null && typeof window?.clearTimeout === "function") {
    window.clearTimeout(closeTimerId);
    closeTimerId = null;
  }

  lockBackgroundScroll(false);

  const { backdrop, toggleBtn } = getDrawerElements();
  if (toggleBtn) {
    toggleBtn.setAttribute("aria-expanded", "false");
    if (restoreFocus && typeof toggleBtn.focus === "function") {
      toggleBtn.focus();
    }
  }

  if (backdrop) {
    const activeEl = typeof document !== "undefined" ? document.activeElement : null;
    if (activeEl && typeof backdrop.contains === "function" && backdrop.contains(activeEl) && typeof activeEl.blur === "function") {
      activeEl.blur();
    }
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");

    const animationsDisabled =
      document.body?.classList?.contains("avero-animations-off") ||
      (typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    if (immediate || animationsDisabled || typeof window?.setTimeout !== "function") {
      backdrop.hidden = true;
    } else {
      closeTimerId = window.setTimeout(() => {
        closeTimerId = null;
        if (backdrop && !backdrop.classList.contains("is-open")) {
          backdrop.hidden = true;
        }
      }, 260);
    }
  }
}

export function openNavDrawer() {
  if (closeTimerId !== null && typeof window?.clearTimeout === "function") {
    window.clearTimeout(closeTimerId);
    closeTimerId = null;
  }

  const { backdrop, toggleBtn, closeBtn } = getDrawerElements();
  if (!backdrop) return;

  syncDrawerProfileSummary();
  backdrop.hidden = false;
  backdrop.setAttribute("aria-hidden", "false");
  void backdrop.offsetWidth;
  backdrop.classList.add("is-open");

  if (toggleBtn) {
    toggleBtn.setAttribute("aria-expanded", "true");
  }
  lockBackgroundScroll(true);

  if (closeBtn && typeof closeBtn.focus === "function") {
    closeBtn.focus();
  }
}

export function toggleNavDrawer() {
  const { backdrop } = getDrawerElements();
  if (!backdrop) return;
  const isOpen = !backdrop.hidden && backdrop.classList.contains("is-open");
  if (isOpen) {
    closeNavDrawer({ restoreFocus: true });
  } else {
    openNavDrawer();
  }
}

function bindDrawerControlsOnce() {
  if (controlsBound) return;
  const { backdrop, toggleBtn, closeBtn } = getDrawerElements();
  if (!backdrop && !toggleBtn && !closeBtn) return;
  controlsBound = true;

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      toggleNavDrawer();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      closeNavDrawer({ restoreFocus: true });
    });
  }

  if (backdrop) {
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        closeNavDrawer({ restoreFocus: true });
      }
    });
  }

  const headerBrandLink = qs(".nav-drawer__header .brand");
  if (headerBrandLink) {
    headerBrandLink.addEventListener("click", () => {
      closeNavDrawer({ immediate: true });
    });
  }

  if (typeof document?.addEventListener === "function") {
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        const current = getDrawerElements().backdrop;
        if (current && !current.hidden && current.classList.contains("is-open")) {
          closeNavDrawer({ restoreFocus: true });
        }
      }
    });
  }
}

function buildNavLink(item, linkClass, { closeOnClick = false } = {}) {
  const attrs = {
    href: item.hash || item.href || "#home"
  };
  if (item.hash) {
    attrs["data-route"] = item.id;
  }

  const link = createElement("a", {
    className: linkClass,
    attrs,
    children: [
      createNavIcon(item.id),
      createElement("span", { text: item.label })
    ]
  });

  if (closeOnClick) {
    link.addEventListener("click", () => {
      closeNavDrawer({ immediate: true });
    });
  }

  return link;
}

function buildDrawerNavigation() {
  const frag = document.createDocumentFragment();

  for (const section of DRAWER_SECTIONS) {
    const list = createElement("ul", { className: "sidebar-nav__list" });
    for (const item of section.items) {
      list.append(
        createElement("li", {
          children: [buildNavLink(item, "sidebar-nav__link", { closeOnClick: true })]
        })
      );
    }

    frag.append(
      createElement("div", {
        className: "nav-drawer__section",
        children: [
          createElement("span", {
            className: "nav-drawer__section-title",
            text: section.title
          }),
          list
        ]
      })
    );
  }

  return frag;
}

function buildBottomNavList() {
  const list = createElement("ul", { className: "bottom-nav__list" });
  const primaryRoutes = MOBILE_PRIMARY_IDS.map((id) =>
    APP_CONFIG.routes.find((r) => r.id === id)
  ).filter(Boolean);

  for (const route of primaryRoutes) {
    list.append(
      createElement("li", {
        children: [buildNavLink(route, "bottom-nav__link")]
      })
    );
  }

  return list;
}

/**
 * Render the left-side navigation drawer items and mobile quick-tab bar.
 * @param {HTMLElement} drawerNavContainer
 * @param {HTMLElement} bottomNavContainer
 */
export function renderNavigation(drawerNavContainer, bottomNavContainer) {
  bindDrawerControlsOnce();
  syncDrawerProfileSummary();

  if (drawerNavContainer) {
    clearElement(drawerNavContainer);
    drawerNavContainer.append(buildDrawerNavigation());
  }

  if (bottomNavContainer) {
    clearElement(bottomNavContainer);
    bottomNavContainer.append(buildBottomNavList());
  }

  closeNavDrawer({ immediate: true });
}

/**
 * Update aria-current state across drawer links and mobile bottom tabs.
 * @param {string} activeRouteId
 */
export function updateActiveNav(activeRouteId) {
  closeNavDrawer({ immediate: true });
  const links = qsa("[data-route]");
  for (const link of links) {
    if (link.getAttribute("data-route") === activeRouteId) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}
