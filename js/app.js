/**
 * AVERO — Application Entry Point
 * By RaynTech | Move Better. Grow Stronger.
 */

import { authService } from "./auth/auth.service.js";
import { performSafeSignOut } from "./auth/auth.ui.js";
import {
  closeNavDrawer,
  renderNavigation,
  syncDrawerProfileSummary,
  updateActiveNav
} from "./components/navbar.js";
import { renderLandingExperience } from "./components/landing-view.js";
import { createErrorBanner, createLoadingState, mountStatusBanner } from "./components/statusBanner.js";
import { showToast } from "./components/toast.js";
import { renderActivityPage } from "./pages/activity.js";
import { renderAppearancePage } from "./pages/appearance.js";
import { renderBackupPage } from "./pages/backup.js";
import { renderBuilderPage } from "./pages/builder.js";
import { renderCompletionSettingsPage } from "./pages/completion-settings.js";
import { renderEditPlanPage } from "./pages/edit-plan.js";
import { renderExerciseDetailsPage } from "./pages/exercise-details.js";
import { renderHistoryPage } from "./pages/history.js";
import { renderHomePage } from "./pages/home.js";
import { renderJournalPage } from "./pages/journal.js";
import { renderLibraryPage } from "./pages/library.js";
import { renderNutritionPage } from "./pages/nutrition.js";
import { mountOnboarding } from "./pages/onboarding.js";
import { renderProfilePage } from "./pages/profile.js";
import { renderProgressPage } from "./pages/progress.js";
import { renderRecoveryPage } from "./pages/recovery.js";
import { renderSessionPage } from "./pages/session.js";
import { renderSettingsPage } from "./pages/settings.js";
import { renderStretchingPage } from "./pages/stretching.js";
import { renderWorkoutsPage } from "./pages/workouts.js";
import { connectivityService } from "./pwa/connectivity.service.js";
import { installService } from "./pwa/install.service.js";
import { swRegisterService } from "./pwa/sw-register.service.js";
import { syncQueueService } from "./pwa/sync-queue.service.js";
import { Router } from "./router.js";
import {
  applyBackgroundToDom,
  DEFAULT_BACKGROUND_SETTINGS
} from "./services/background.service.js";
import { backupService } from "./services/backup.service.js";
import {
  fetchCloudProfile,
  flushPendingSyncQueue,
  loadWorkoutHistory,
  syncAchievementsFromCloud,
  syncExerciseVideoPreferencesFromCloud,
  syncWalkingLogsFromCloud
} from "./services/cloud-sync.service.js";
import { syncScheduleOverridesFromCloud } from "./services/calendar.service.js";
import { syncEnergyCheckinsFromCloud } from "./services/checkin.service.js";
import { syncDashboardLayoutFromCloud } from "./services/dashboard.service.js";
import { syncPlanReviewsFromCloud } from "./services/experience-review.service.js";
import { syncWorkoutJournalFromCloud } from "./services/journal.service.js";
import { syncFavoriteExercisesFromCloud } from "./services/library.service.js";
import { syncMusicShortcutsFromCloud } from "./services/music.service.js";
import { notificationService } from "./services/notification.service.js";
import { syncNutritionFromCloud } from "./services/nutrition.service.js";
import { syncPerformanceLogsFromCloud } from "./services/performance.service.js";
import {
  syncSavedAlternativesFromCloud,
  syncWorkoutPlansFromCloud
} from "./services/plan-editor.service.js";
import { syncDailyExerciseCompletionsFromCloud } from "./services/workout.service.js";
import {
  applyAllPersonalization,
  applyInteractionPreferencesToDom
} from "./services/personalization.service.js";
import { syncCustomRoutinesFromCloud } from "./services/routine.service.js";
import { applyFontToDom, initFontSystem } from "./services/font.service.js";
import {
  clearAllStoredImages,
  getStoredImage,
  IMAGE_SLOTS
} from "./services/image-storage.service.js";
import {
  applyCloudProfileRecord,
  DEFAULT_PROFILE_DATA,
  getUserProfile,
  isOnboardingCompleted
} from "./services/profile.service.js";
import { reminderService } from "./services/reminder.service.js";
import { observeScrollFlipReveals } from "./services/scroll-animation.service.js";
import { applyThemeToDom, initThemeSystem } from "./services/theme.service.js";
import { storageService } from "./services/storage.service.js";
import { clearElement, createElement, qs } from "./utils/dom.js";
import { getInitials, logServiceError } from "./utils/helpers.js";

let activeRouter = null;
let logoutHandlersAttached = false;

function hasCompletedUserProfile() {
  const profile = getUserProfile();
  return (
    isOnboardingCompleted() &&
    typeof profile.name === "string" &&
    profile.name.trim().length > 0
  );
}

async function syncHeaderAvatar() {
  const avatarLink = qs("#header-avatar-link");
  if (!avatarLink) return;
  const profile = getUserProfile();
  const imgUrl = await getStoredImage(IMAGE_SLOTS.PROFILE_AVATAR);

  clearElement(avatarLink);
  if (imgUrl) {
    avatarLink.append(createElement("img", { attrs: { src: imgUrl, alt: "" } }));
  } else {
    avatarLink.textContent = getInitials(profile.name);
  }
}

function syncSidebarAccountLabel() {
  const labelEl = qs("#sidebar-account-label");
  if (labelEl) {
    const authState = authService.getState();
    const profile = getUserProfile();
    if (authState.isAuthenticated && authState.user) {
      labelEl.textContent = authState.user.email || profile.name || "Signed In";
      labelEl.setAttribute("title", labelEl.textContent);
    } else if (profile.name) {
      labelEl.textContent = `${profile.name} (Local)`;
      labelEl.setAttribute("title", labelEl.textContent);
    } else {
      labelEl.textContent = "Local Session";
    }
  }
  syncDrawerProfileSummary();
}

function attachGlobalLogoutControls() {
  if (logoutHandlersAttached) return;
  logoutHandlersAttached = true;

  const onTriggerLogout = () => {
    closeNavDrawer({ immediate: true });
    const wasAuthed = authService.getState().isAuthenticated;
    performSafeSignOut(async () => {
      if (!wasAuthed) {
        await clearSignedOutSessionData();
        showOnboardingFlow({ startStep: 0, accountSwitchedNotice: true });
      }
    });
  };

  const sidebarLogoutBtn = qs("#sidebar-logout-btn");
  if (sidebarLogoutBtn) {
    sidebarLogoutBtn.addEventListener("click", onTriggerLogout);
  }
  const mobileLogoutBtn = qs("#mobile-logout-btn");
  if (mobileLogoutBtn) {
    mobileLogoutBtn.addEventListener("click", onTriggerLogout);
  }
}

async function handleManualOrReconnectSync() {
  const res = await flushPendingSyncQueue();
  if (res.flushed > 0) {
    showToast(`Synchronized ${res.flushed} offline change(s) to cloud.`);
  }
}

async function hydrateCloudSessionData(currentUserId = null) {
  const activeUserId = currentUserId || authService.getState().user?.id || null;
  const previousUserId = storageService.get("active_auth_user_id", null);

  if (previousUserId && activeUserId && previousUserId !== activeUserId) {
    // Prevent stale local records from another authenticated account leaking into the new session
    await clearSignedOutSessionData({ clearHash: false });
  }
  if (activeUserId) {
    storageService.set("active_auth_user_id", activeUserId);
  }

  await flushPendingSyncQueue();
  const cloudProfile = await fetchCloudProfile();

  if (!cloudProfile && !previousUserId && activeUserId) {
    // Clean initial slate for a newly authenticated account if pre-login local profile was empty/uncompleted
    const localProfile = getUserProfile();
    if (!localProfile.onboardingCompleted) {
      await clearSignedOutSessionData({ clearHash: false });
      storageService.set("active_auth_user_id", activeUserId);
    }
  }

  if (cloudProfile) {
    applyCloudProfileRecord(cloudProfile);
  }

  await Promise.all([
    loadWorkoutHistory(),
    syncDailyExerciseCompletionsFromCloud(),
    syncExerciseVideoPreferencesFromCloud(),
    syncWalkingLogsFromCloud(),
    syncAchievementsFromCloud(),
    syncScheduleOverridesFromCloud(),
    syncFavoriteExercisesFromCloud(),
    syncMusicShortcutsFromCloud(),
    syncEnergyCheckinsFromCloud(),
    syncCustomRoutinesFromCloud(),
    syncWorkoutJournalFromCloud(),
    syncDashboardLayoutFromCloud(),
    syncPerformanceLogsFromCloud(),
    syncNutritionFromCloud(),
    syncWorkoutPlansFromCloud(),
    syncSavedAlternativesFromCloud(),
    syncPlanReviewsFromCloud()
  ]);

  const hydratedProfile = getUserProfile();
  initFontSystem();
  await initThemeSystem(() => getStoredImage(IMAGE_SLOTS.THEME_IMAGE));
  applyInteractionPreferencesToDom(hydratedProfile);
  await applyAllPersonalization("home");
  await syncHeaderAvatar();
  syncSidebarAccountLabel();
}

async function clearSignedOutSessionData({ clearHash = true } = {}) {
  closeNavDrawer({ immediate: true });
  reminderService.stopScheduler();
  notificationService.onInAppReminder = null;

  if (activeRouter) {
    activeRouter.destroy();
    activeRouter = null;
  }

  const mainOutlet = qs("#app-main");
  if (mainOutlet) clearElement(mainOutlet);
  const statusRegion = qs("#status-banner-region");
  if (statusRegion) clearElement(statusRegion);

  syncQueueService.clearQueue();
  backupService.resetAllData();
  await clearAllStoredImages();

  applyThemeToDom(DEFAULT_PROFILE_DATA.preferences, "");
  applyFontToDom(DEFAULT_PROFILE_DATA.preferences);
  applyInteractionPreferencesToDom(DEFAULT_PROFILE_DATA.preferences);
  applyBackgroundToDom({
    effectiveMode: "dark",
    routeId: "home",
    settings: DEFAULT_BACKGROUND_SETTINGS
  });

  const avatarLink = qs("#header-avatar-link");
  if (avatarLink) {
    clearElement(avatarLink);
    avatarLink.textContent = "AV";
  }

  const sidebarLabel = qs("#sidebar-account-label");
  if (sidebarLabel) {
    sidebarLabel.textContent = "Signed Out";
  }

  if (
    clearHash &&
    typeof window !== "undefined" &&
    window.location.hash &&
    typeof window.history?.replaceState === "function"
  ) {
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`
    );
  }
}

function showMainApp() {
  const onboardingRoot = qs("#onboarding-root");
  const appShell = qs("#app-shell");
  const sidebarNav = qs("#sidebar-nav");
  const bottomNav = qs("#bottom-nav");
  const statusRegion = qs("#status-banner-region");
  const mainOutlet = qs("#app-main");

  if (!appShell || !mainOutlet) {
    console.error("[AVERO:app.showMainApp] Missing #app-shell or #app-main.");
    return;
  }

  if (onboardingRoot) {
    clearElement(onboardingRoot);
    onboardingRoot.hidden = true;
  }
  appShell.hidden = false;

  renderNavigation(sidebarNav, bottomNav);
  attachGlobalLogoutControls();
  syncSidebarAccountLabel();
  syncHeaderAvatar();
  mountStatusBanner(statusRegion, {
    onManualSync: handleManualOrReconnectSync
  });

  if (activeRouter) {
    activeRouter.destroy();
  }

  const handleLocalSignOutFallback = async () => {
    if (!authService.getState().isAuthenticated) {
      await clearSignedOutSessionData();
      showOnboardingFlow({ startStep: 0, accountSwitchedNotice: true });
    }
  };

  const refreshVisualChrome = async () => {
    const routeId = activeRouter?.resolveRouteId?.() || "home";
    await applyAllPersonalization(routeId);
    await syncHeaderAvatar();
    syncSidebarAccountLabel();
    renderNavigation(sidebarNav, bottomNav);
    updateActiveNav(routeId);
  };

  activeRouter = new Router({
    outlet: mainOutlet,
    pages: {
      home: renderHomePage,
      workouts: renderWorkoutsPage,
      "edit-plan": renderEditPlanPage,
      activity: renderActivityPage,
      nutrition: renderNutritionPage,
      progress: renderProgressPage,
      library: renderLibraryPage,
      "exercise-details": renderExerciseDetailsPage,
      builder: renderBuilderPage,
      journal: renderJournalPage,
      recovery: renderRecoveryPage,
      stretching: renderStretchingPage,
      welcome: () =>
        renderLandingExperience({
          showBackToApp: true,
          onGetStarted: () => {
            window.location.hash = "#home";
          }
        }),
      session: renderSessionPage,
      history: renderHistoryPage,
      appearance: () =>
        renderAppearancePage({
          onVisualUpdated: refreshVisualChrome
        }),
      "completion-settings": renderCompletionSettingsPage,
      backup: () =>
        renderBackupPage({
          onDataChanged: async () => {
            initFontSystem();
            await initThemeSystem(() => getStoredImage(IMAGE_SLOTS.THEME_IMAGE));
            await refreshVisualChrome();
          },
          onAccountDeleted: () => showOnboardingFlow({ startStep: 0 }),
          onSignedOutLocal: handleLocalSignOutFallback
        }),
      profile: () =>
        renderProfilePage({
          onHeaderSync: refreshVisualChrome,
          onSignedOutLocal: handleLocalSignOutFallback
        }),
      settings: () =>
        renderSettingsPage({
          onResetOnboarding: () => showOnboardingFlow({ startStep: 0 }),
          onSignedOutLocal: handleLocalSignOutFallback
        })
    },
    onRouteChange: (routeId) => {
      updateActiveNav(routeId);
      applyAllPersonalization(routeId);
      applyInteractionPreferencesToDom(getUserProfile());
      observeScrollFlipReveals(mainOutlet);
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  });

  if (
    !window.location.hash ||
    window.location.hash.includes("access_token=")
  ) {
    window.location.hash = "#home";
  }
  activeRouter.start();

  reminderService.startScheduler((message) => {
    showToast(message);
  });
}

function showOnboardingFlow({
  startStep = 0,
  prefillName = "",
  accountSwitchedNotice = false
} = {}) {
  const onboardingRoot = qs("#onboarding-root");
  const appShell = qs("#app-shell");

  closeNavDrawer({ immediate: true });
  reminderService.stopScheduler();

  if (!onboardingRoot) {
    showMainApp();
    return;
  }

  if (activeRouter) {
    activeRouter.destroy();
    activeRouter = null;
  }

  if (appShell) {
    appShell.hidden = true;
  }
  onboardingRoot.hidden = false;

  mountOnboarding(
    onboardingRoot,
    () => {
      window.location.hash = "#home";
      showMainApp();
    },
    {
      startStep,
      prefillName,
      accountSwitchedNotice
    }
  );
}

async function clearBrowserSwCachesAndReload() {
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if (typeof caches !== "undefined") {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    }
  } catch (err) {
    logServiceError("app.resetCache", err);
  }
  window.location.reload();
}

async function initApp() {
  applyAllPersonalization("home");

  const mainOutlet = qs("#app-main");
  if (mainOutlet) {
    clearElement(mainOutlet);
    mainOutlet.append(createLoadingState("Starting AVERO..."));
  }

  try {
    connectivityService.init();
    connectivityService.setPendingCount(syncQueueService.getQueue().length);
    installService.init();
    swRegisterService.register();

    connectivityService.subscribe((state) => {
      if (state.status === "reconnecting") {
        handleManualOrReconnectSync();
      }
    });

    const authTimeoutMs = 5000;
    let authTimerId = null;
    const initialAuth = await Promise.race([
      authService.init().finally(() => {
        if (authTimerId !== null) window.clearTimeout(authTimerId);
      }),
      new Promise((resolve) => {
        authTimerId = window.setTimeout(() => {
          resolve({ ...authService.getState(), timedOut: true });
        }, authTimeoutMs);
      })
    ]);

    let activeAuthUserId = initialAuth?.user?.id || null;
    let wasAuthenticated = Boolean(initialAuth && initialAuth.isAuthenticated);

    if (wasAuthenticated) {
      try {
        await hydrateCloudSessionData(activeAuthUserId);
      } catch (syncError) {
        logServiceError("app.hydrateInitial", syncError);
      }
    }

    let transitionQueue = Promise.resolve();
    authService.subscribe((state) => {
      transitionQueue = transitionQueue.then(async () => {
        const nextUserId = state.user?.id || null;

        // Newly signed in OR switched directly to a different user ID
        if (state.isAuthenticated && (!wasAuthenticated || nextUserId !== activeAuthUserId)) {
          wasAuthenticated = true;
          activeAuthUserId = nextUserId;
          try {
            await hydrateCloudSessionData(nextUserId);
          } catch (syncError) {
            logServiceError("app.hydrateSubscribe", syncError);
          }
          if (hasCompletedUserProfile()) {
            showMainApp();
          } else {
            const metaName =
              state.user?.user_metadata?.full_name ||
              state.user?.user_metadata?.name ||
              getUserProfile().name ||
              "";
            showOnboardingFlow({ startStep: 1, prefillName: metaName });
          }
          return;
        }

        // Signed out cleanly or session expired
        if (wasAuthenticated && !state.isAuthenticated) {
          wasAuthenticated = false;
          activeAuthUserId = null;
          if (state.signedOutExplicitly) {
            await clearSignedOutSessionData();
            showOnboardingFlow({ startStep: 0, accountSwitchedNotice: true });
          } else {
            showToast(
              "Your sign-in session expired. Local data is safe; sign in again to sync.",
              "error"
            );
          }
        }
      });
    });

    if (wasAuthenticated) {
      if (hasCompletedUserProfile()) {
        showMainApp();
      } else {
        const metaName =
          initialAuth.user?.user_metadata?.full_name ||
          initialAuth.user?.user_metadata?.name ||
          getUserProfile().name ||
          "";
        showOnboardingFlow({ startStep: 1, prefillName: metaName });
      }
    } else if (hasCompletedUserProfile()) {
      showMainApp();
    } else {
      showOnboardingFlow({ startStep: 0 });
    }
  } catch (error) {
    logServiceError("app.initApp", error);
    if (mainOutlet) {
      clearElement(mainOutlet);
      mainOutlet.append(
        createErrorBanner({
          title: "Unable to Finish Starting AVERO",
          message:
            "A local startup or cached Service Worker error interrupted loading. Refreshing or clearing cached files fixes this safely without deleting your workouts.",
          actionLabel: "Reset App Cache & Reload",
          onAction: clearBrowserSwCachesAndReload
        })
      );
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
