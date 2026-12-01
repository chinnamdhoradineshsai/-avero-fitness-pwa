/**
 * AVERO — Navigation Component (Desktop Sidebar + Mobile Bottom Bar + More Drawer)
 * By RaynTech
 */

import { APP_CONFIG } from "../config/app.config.js";
import { getUserProfile } from "../services/profile.service.js";
import { getStoredImage, IMAGE_SLOTS } from "../services/image-storage.service.js";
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
  more: "M4 6h16M4 12h16M4 18h16",
  library: "M4 5h6v14H4zM14 5h6v14h-6z",
  appearance: "M12 3a9 9 0 1 0 0 18 2 2 0 0 0 2-2v-1a2 2 0 0 1 2-2h1a4 4 0 0 0 4-4c0-5-4-9-9-9z",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  backup: "M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2",
  stretching: "M5 12h14M12 5v14",
  builder: "M12 5v14M5 12h14"
};

const MOBILE_PRIMARY_IDS = ["home", "workouts", "nutrition", "progress"];

const MORE_DRAWER_ROUTES = [
  { id: "edit-plan", label: "Edit Workout Plan", hash: "#edit-plan" },
  { id: "activity", label: "Activity & Steps", hash: "#activity" },
  { id: "profile", label: "Profile & Preferences", hash: "#profile" },
  { id: "appearance", label: "Theme & Appearance", hash: "#appearance" },
  { id: "library", label: "Exercise Library", hash: "#library" },
  { id: "stretching", label: "Stretching & Mobility", hash: "#stretching" },
  { id: "recovery", label: "Recovery Centre", hash: "#recovery" },
  { id: "builder", label: "Custom Builder", hash: "#builder" },
  { id: "journal", label: "Journal & Reviews", hash: "#journal" },
  { id: "history", label: "Workout History", hash: "#history" },
  { id: "settings", label: "Settings & Reminders", hash: "#settings" },
  { id: "backup", label: "Backup & Export", hash: "#backup" }
];

let moreDrawerBackdropEl = null;
let moreDrawerTriggerBtn = null;
let escHandlerBound = false;

/**
 * Create an inline SVG icon for a route.
 * @param {string} iconKey
 * @returns {SVGSVGElement}
 */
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

function buildNavLink(route, linkClass) {
  return createElement("a", {
    className: linkClass,
    attrs: {
      href: route.hash,
      "data-route": route.id
    },
    children: [
      createNavIcon(route.id),
      createElement("span", { text: route.label })
    ]
  });
}

function closeMoreDrawer() {
  if (moreDrawerBackdropEl) {
    moreDrawerBackdropEl.classList.remove("is-open");
    moreDrawerBackdropEl.setAttribute("aria-hidden", "true");
  }
  if (moreDrawerTriggerBtn) {
    moreDrawerTriggerBtn.setAttribute("aria-expanded", "false");
  }
}

function openMoreDrawer() {
  if (moreDrawerBackdropEl) {
    moreDrawerBackdropEl.classList.add("is-open");
    moreDrawerBackdropEl.setAttribute("aria-hidden", "false");
  }
  if (moreDrawerTriggerBtn) {
    moreDrawerTriggerBtn.setAttribute("aria-expanded", "true");
  }
}

function toggleMoreDrawer() {
  if (moreDrawerBackdropEl?.classList.contains("is-open")) {
    closeMoreDrawer();
  } else {
    openMoreDrawer();
  }
}

function ensureMoreDrawer() {
  const host = qs("#app-shell") || document.body;
  if (!moreDrawerBackdropEl) {
    moreDrawerBackdropEl = createElement("div", {
      className: "more-drawer-backdrop",
      attrs: { id: "mobile-more-drawer-backdrop", "aria-hidden": "true" }
    });
    moreDrawerBackdropEl.addEventListener("click", (event) => {
      if (event.target === moreDrawerBackdropEl) {
        closeMoreDrawer();
      }
    });
    host.append(moreDrawerBackdropEl);
  } else if (!moreDrawerBackdropEl.isConnected) {
    host.append(moreDrawerBackdropEl);
  }

  clearElement(moreDrawerBackdropEl);

  const profile = getUserProfile();
  const displayName = profile?.name || "AVERO Athlete";

  const avatar = createElement("div", {
    className: "avatar",
    text: getInitials(displayName),
    attrs: { "aria-hidden": "true" }
  });

  getStoredImage(IMAGE_SLOTS.PROFILE_AVATAR).then((imgUrl) => {
    if (imgUrl && avatar.isConnected) {
      clearElement(avatar);
      avatar.append(createElement("img", { attrs: { src: imgUrl, alt: "" } }));
    }
  });

  const userCard = createElement("div", {
    className: "cluster-between card profile-card--themed",
    children: [
      createElement("div", {
        className: "cluster",
        children: [
          avatar,
          createElement("div", {
            children: [
              createElement("strong", { text: displayName }),
              createElement("p", {
                className: "card-meta",
                text: `${profile?.experience || "Beginner"} · ${profile?.equipment || "No equipment"}`
              })
            ]
          })
        ]
      }),
      createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Close",
        attrs: { type: "button", "aria-label": "Close navigation drawer" },
        bind: { click: closeMoreDrawer }
      })
    ]
  });

  const drawerList = createElement("ul", { className: "more-drawer__list" });
  for (const item of MORE_DRAWER_ROUTES) {
    const link = createElement("a", {
      className: "more-drawer__link",
      attrs: {
        href: item.hash,
        "data-route": item.id
      },
      children: [
        createNavIcon(item.id),
        createElement("span", { text: item.label })
      ],
      bind: { click: () => closeMoreDrawer() }
    });
    drawerList.append(createElement("li", { children: [link] }));
  }

  const logoutBtn = createElement("button", {
    className: "btn btn--danger btn--block",
    text: "Log Out",
    attrs: { type: "button", id: "more-drawer-logout-btn" },
    bind: {
      click: () => {
        closeMoreDrawer();
        const targetBtn =
          document.getElementById("mobile-logout-btn") ||
          document.getElementById("sidebar-logout-btn");
        if (targetBtn) {
          targetBtn.click();
        }
      }
    }
  });

  const drawerPanel = createElement("section", {
    className: "more-drawer",
    attrs: {
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "More navigation pages"
    },
    children: [
      createElement("div", { className: "more-drawer__handle", attrs: { "aria-hidden": "true" } }),
      userCard,
      drawerList,
      createElement("div", {
        className: "mt-space-2",
        children: [logoutBtn]
      })
    ]
  });

  moreDrawerBackdropEl.append(drawerPanel);

  if (!escHandlerBound && typeof document?.addEventListener === "function") {
    escHandlerBound = true;
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMoreDrawer();
      }
    });
  }
}

/**
 * Build a navigation list for either sidebar or mobile bottom bar.
 * @param {"sidebar"|"bottom"} variant
 * @returns {HTMLUListElement}
 */
function buildNavList(variant) {
  const listClass =
    variant === "sidebar" ? "sidebar-nav__list" : "bottom-nav__list";
  const linkClass =
    variant === "sidebar" ? "sidebar-nav__link" : "bottom-nav__link";

  const list = createElement("ul", { className: listClass });

  if (variant === "sidebar") {
    for (const route of APP_CONFIG.routes) {
      list.append(createElement("li", { children: [buildNavLink(route, linkClass)] }));
    }
    return list;
  }

  const primaryRoutes = MOBILE_PRIMARY_IDS.map((id) =>
    APP_CONFIG.routes.find((r) => r.id === id)
  ).filter(Boolean);

  for (const route of primaryRoutes) {
    list.append(
      createElement("li", {
        children: [buildNavLink(route, linkClass)]
      })
    );
  }

  moreDrawerTriggerBtn = createElement("button", {
    className: "bottom-nav__more-btn",
    attrs: {
      type: "button",
      id: "bottom-nav-more-btn",
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
      "aria-controls": "mobile-more-drawer-backdrop"
    },
    children: [
      createNavIcon("more"),
      createElement("span", { text: "More" })
    ],
    bind: { click: toggleMoreDrawer }
  });

  list.append(createElement("li", { children: [moreDrawerTriggerBtn] }));
  return list;
}

/**
 * Render desktop sidebar, mobile 5-tab bottom navigation, and slide-up More drawer.
 * @param {HTMLElement} sidebarNavContainer
 * @param {HTMLElement} bottomNavContainer
 */
export function renderNavigation(sidebarNavContainer, bottomNavContainer) {
  if (sidebarNavContainer) {
    clearElement(sidebarNavContainer);
    sidebarNavContainer.append(buildNavList("sidebar"));
  }
  if (bottomNavContainer) {
    clearElement(bottomNavContainer);
    bottomNavContainer.append(buildNavList("bottom"));
    ensureMoreDrawer();
  }
}

/**
 * Update aria-current state across all navigation containers and drawer.
 * @param {string} activeRouteId
 */
export function updateActiveNav(activeRouteId) {
  closeMoreDrawer();
  const links = qsa("[data-route]");
  for (const link of links) {
    if (link.getAttribute("data-route") === activeRouteId) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  if (moreDrawerTriggerBtn) {
    const isInMore = MORE_DRAWER_ROUTES.some((item) => item.id === activeRouteId);
    if (isInMore) {
      moreDrawerTriggerBtn.setAttribute("aria-current", "page");
    } else {
      moreDrawerTriggerBtn.removeAttribute("aria-current");
    }
  }
}
