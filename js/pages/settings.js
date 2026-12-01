/**
 * AVERO — Settings & Reminders Page
 * By RaynTech
 */

import { authService } from "../auth/auth.service.js";
import { performSafeSignOut } from "../auth/auth.ui.js";
import { createSectionHeading } from "../components/card.js";
import { createDeviceIntegrationCard } from "../components/device-integration-card.js";
import { createFormField, setFieldError } from "../components/forms.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { installService } from "../pwa/install.service.js";
import {
  DURATION_BREAKDOWNS,
  PLAN_DURATION_DISCLAIMER,
  PLAN_DURATIONS,
  SUGGESTED_STEP_GOALS
} from "../data/workout-plans.js";
import { backupService } from "../services/backup.service.js";
import {
  getNotificationSettings,
  getTimezoneOptions,
  NOTIFICATION_CHANNELS,
  notificationService,
  saveNotificationSettings,
  SCHEDULE_MODES,
  WEEKDAY_OPTIONS
} from "../services/notification.service.js";
import { SOUND_PRESETS } from "../services/sound.service.js";
import {
  ACTIVITY_PREFERENCE_OPTIONS,
  DURATION_OPTIONS,
  formatDurationLabel,
  getUserProfile,
  MOBILITY_COMFORT_OPTIONS,
  resetUserProfile,
  saveUserProfile
} from "../services/profile.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { formatIsoDate } from "../utils/date.js";
import { formatNumber } from "../utils/helpers.js";
import { validateStepGoal } from "../utils/validation.js";

/**
 * Trigger browser download of a JSON export file.
 * @param {Object} payload
 */
function downloadJsonBackup(payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `avero-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * Render the Settings & Reminders Page.
 * @param {Object} [callbacks]
 * @param {() => void} [callbacks.onResetOnboarding]
 * @returns {HTMLElement}
 */
export function renderSettingsPage({ onResetOnboarding, onSignedOutLocal } = {}) {
  const root = createElement("div", { className: "form-stack" });

  function render() {
    clearElement(root);
    const profile = getUserProfile();
    const breakdown =
      DURATION_BREAKDOWNS[profile.preferredDuration] || DURATION_BREAKDOWNS[30];

    const header = createElement("section", {
      className: "page-header",
      children: [
        createElement("span", { className: "page-eyebrow", text: "Plan & Preferences" }),
        createElement("h1", { text: "Settings & Reminders" }),
        createElement("p", {
          className: "page-subtitle",
          text: "Customize your plan duration, daily exercise time, walking goals, and optional reminders."
        }),
        createElement("div", {
          className: "btn-group",
          children: [
            createElement("a", {
              className: "btn btn--secondary btn--sm",
              text: "Appearance & Themes",
              attrs: { href: "#appearance" }
            }),
            createElement("a", {
              className: "btn btn--secondary btn--sm",
              text: "Completion Experience",
              attrs: { href: "#completion-settings" }
            })
          ]
        })
      ]
    });

    // ---- 1. Plan Duration & Daily Availability ----
    const planSelect = createFormField({
      id: "settings-plan-duration",
      label: "Plan Duration",
      type: "select",
      value: profile.planDuration,
      options: PLAN_DURATIONS.map((p) => p.id)
    });
    // Replace option text with human labels
    Array.from(planSelect.input.options).forEach((opt) => {
      const match = PLAN_DURATIONS.find((p) => p.id === opt.value);
      if (match) opt.textContent = match.label;
    });

    const planStatusSelect = createFormField({
      id: "settings-plan-status",
      label: "Plan Status",
      type: "select",
      value: profile.planStatus,
      options: ["active", "paused", "not_started"]
    });
    Array.from(planStatusSelect.input.options).forEach((opt) => {
      if (opt.value === "active") opt.textContent = "Active";
      if (opt.value === "paused") opt.textContent = "Paused";
      if (opt.value === "not_started") opt.textContent = "Not Started";
    });

    const availabilitySelect = createFormField({
      id: "settings-availability",
      label: "Daily Exercise Availability (15 min – 2 hours)",
      type: "select",
      value: String(profile.preferredDuration),
      options: DURATION_OPTIONS.map((d) => String(d)),
      hint: `Current session structure: ${breakdown.warmup} min warm-up + ${breakdown.main} min main & rest + ${breakdown.cooldown} min cool-down (never forced to fill full time).`
    });
    Array.from(availabilitySelect.input.options).forEach((opt) => {
      opt.textContent = formatDurationLabel(Number(opt.value));
    });

    const mobilityField = createFormField({
      id: "settings-mobility-comfort",
      label: "Mobility & Exercise Comfort",
      type: "select",
      value: profile.mobilityComfort || MOBILITY_COMFORT_OPTIONS[0],
      options: MOBILITY_COMFORT_OPTIONS
    });

    const activityPrefField = createFormField({
      id: "settings-activity-preference",
      label: "Activity Preference",
      type: "select",
      value: profile.activityPreference || ACTIVITY_PREFERENCE_OPTIONS[0],
      options: ACTIVITY_PREFERENCE_OPTIONS
    });

    const planDatesInfo = createElement("ul", {
      className: "info-list",
      children: [
        createElement("li", {
          className: "info-list-item",
          children: [
            createElement("span", { className: "info-label", text: "Plan Start Date" }),
            createElement("span", {
              className: "info-value",
              text: formatIsoDate(profile.planStartDate)
            })
          ]
        }),
        createElement("li", {
          className: "info-list-item",
          children: [
            createElement("span", { className: "info-label", text: "Expected End Date" }),
            createElement("span", {
              className: "info-value",
              text: formatIsoDate(profile.planEndDate)
            })
          ]
        })
      ]
    });

    const savePlanBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Save Plan & Availability",
      attrs: { type: "submit" }
    });

    const planForm = createElement("form", {
      className: "form-stack",
      children: [
        createElement("div", {
          className: "form-row",
          children: [planSelect.group, planStatusSelect.group]
        }),
        availabilitySelect.group,
        createElement("div", {
          className: "form-row",
          children: [mobilityField.group, activityPrefField.group]
        }),
        planDatesInfo,
        createElement("p", { className: "card-meta", text: PLAN_DURATION_DISCLAIMER }),
        createElement("div", { className: "btn-group", children: [savePlanBtn] })
      ]
    });

    planForm.addEventListener("submit", (event) => {
      event.preventDefault();
      saveUserProfile({
        planDuration: planSelect.input.value,
        planStatus: planStatusSelect.input.value,
        preferredDuration: Number(availabilitySelect.input.value),
        mobilityComfort: mobilityField.input.value,
        activityPreference: activityPrefField.input.value
      });
      showToast("Plan and daily exercise availability updated.");
      render();
    });

    const planCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Consistency Plan & Time" }),
        planForm
      ]
    });

    // ---- 2. Walking Preference & Flexible Daily Step Goal ----
    const walkingToggle = createElement("input", {
      attrs: { type: "checkbox", id: "settings-include-walking" }
    });
    walkingToggle.checked = profile.includeWalking;

    const stepGoalField = createFormField({
      id: "settings-step-goal",
      label: "Comfortable Daily Step Goal",
      type: "number",
      value: profile.dailyStepTarget,
      hint: "Optional examples below—choose any comfortable number between 1,000 and 50,000.",
      min: 1000,
      max: 50000
    });

    const quickGoalButtons = SUGGESTED_STEP_GOALS.map((preset) => {
      const btn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: `${formatNumber(preset.value)}`,
        attrs: { type: "button", title: preset.label }
      });
      btn.addEventListener("click", () => {
        stepGoalField.input.value = String(preset.value);
        setFieldError(stepGoalField.input, stepGoalField.errorEl, "");
      });
      return btn;
    });

    const saveWalkingBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Save Walking Settings",
      attrs: { type: "submit" }
    });

    const walkingForm = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [
        createElement("label", {
          className: "checkbox-row",
          attrs: { for: "settings-include-walking" },
          children: [
            walkingToggle,
            createElement("span", {
              text: "Include walking in my weekly activity plan"
            })
          ]
        }),
        stepGoalField.group,
        createElement("div", {
          className: "btn-group",
          children: quickGoalButtons
        }),
        createElement("div", { className: "btn-group", children: [saveWalkingBtn] })
      ]
    });

    walkingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const check = validateStepGoal(stepGoalField.input.value);
      if (!check.valid) {
        setFieldError(stepGoalField.input, stepGoalField.errorEl, check.error);
        return;
      }
      setFieldError(stepGoalField.input, stepGoalField.errorEl, "");
      saveUserProfile({
        includeWalking: walkingToggle.checked,
        dailyStepTarget: check.value
      });
      showToast("Walking preferences saved.");
      render();
    });

    const walkingCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Walking & Step Goal" }),
        walkingForm
      ]
    });

    // ---- 3. Daily Notifications & Reminders (All 6 Configurable Channels) ----
    const notifDraft = getNotificationSettings();
    let permissionState = notificationService.getPermissionState();

    const tzSelect = createElement("select", {
      className: "form-control",
      attrs: { id: "settings-notif-timezone", "aria-label": "Local timezone" },
      children: getTimezoneOptions().map((tz) => {
        const opt = createElement("option", { text: tz, attrs: { value: tz } });
        if (tz === notifDraft.timezone) opt.selected = true;
        return opt;
      })
    });
    tzSelect.addEventListener("change", () => {
      notifDraft.timezone = tzSelect.value;
    });

    const soundMasterCheck = createElement("input", {
      attrs: { type: "checkbox", id: "settings-notif-sound-enabled" }
    });
    soundMasterCheck.checked = notifDraft.soundEnabled;
    soundMasterCheck.addEventListener("change", () => {
      notifDraft.soundEnabled = soundMasterCheck.checked;
    });

    const permBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text:
        permissionState === "granted"
          ? "Browser Permission Granted"
          : permissionState === "denied"
            ? "Permission Blocked in Browser"
            : "Enable Browser Notifications",
      attrs: { type: "button", id: "settings-notif-perm-btn" }
    });
    permBtn.disabled = permissionState === "granted" || permissionState === "unsupported";
    permBtn.addEventListener("click", async () => {
      permissionState = await notificationService.requestPermission();
      showToast(`Notification permission state: ${permissionState}`);
      render();
    });

    const channelsGrid = createElement("div", { className: "notif-channel-grid" });

    for (const def of NOTIFICATION_CHANNELS) {
      const ch = notifDraft.channels[def.id];
      const walkingDisabled = def.id === "walking" && !profile.includeWalking;

      const card = createElement("article", {
        className: ch.enabled && !walkingDisabled
          ? "notif-channel-card notif-channel-card--active"
          : "notif-channel-card"
      });

      const toggleCb = createElement("input", {
        attrs: { type: "checkbox", id: `settings-notif-enabled-${def.id}` }
      });
      toggleCb.checked = Boolean(ch.enabled && !walkingDisabled);
      toggleCb.disabled = walkingDisabled;

      const timeInput = createElement("input", {
        className: "form-control",
        attrs: {
          type: "time",
          id: `settings-notif-time-${def.id}`,
          value: ch.time,
          "aria-label": `${def.title} time`
        }
      });
      timeInput.disabled = walkingDisabled;
      timeInput.addEventListener("change", () => {
        if (/^\d{2}:\d{2}$/.test(timeInput.value)) {
          ch.time = timeInput.value;
        }
      });

      const schedSelect = createElement("select", {
        className: "form-control",
        attrs: { id: `settings-notif-sched-${def.id}`, "aria-label": `${def.title} schedule` },
        children: SCHEDULE_MODES.map((m) => {
          const opt = createElement("option", { text: m.label, attrs: { value: m.id } });
          if (m.id === ch.schedule) opt.selected = true;
          return opt;
        })
      });
      schedSelect.disabled = walkingDisabled;

      const soundSelect = createElement("select", {
        className: "form-control",
        attrs: { id: `settings-notif-sound-${def.id}`, "aria-label": `${def.title} sound` },
        children: SOUND_PRESETS.map((s) => {
          const opt = createElement("option", { text: s.label, attrs: { value: s.id } });
          if (s.id === ch.sound) opt.selected = true;
          return opt;
        })
      });
      soundSelect.disabled = walkingDisabled;
      soundSelect.addEventListener("change", () => {
        ch.sound = soundSelect.value;
      });

      const daysRow = createElement("div", { className: "notif-days-row" });
      function renderDayPills() {
        clearElement(daysRow);
        daysRow.hidden = ch.schedule !== "custom";
        if (ch.schedule !== "custom") return;

        for (const dayOpt of WEEKDAY_OPTIONS) {
          const active = ch.days.includes(dayOpt.id);
          const pill = createElement("button", {
            className: "notif-day-pill",
            text: dayOpt.label,
            attrs: {
              type: "button",
              "aria-pressed": String(active),
              "aria-label": `${dayOpt.fullLabel} for ${def.title}`
            }
          });
          pill.disabled = walkingDisabled;
          pill.addEventListener("click", () => {
            if (ch.days.includes(dayOpt.id) && ch.days.length > 1) {
              ch.days = ch.days.filter((d) => d !== dayOpt.id);
            } else if (!ch.days.includes(dayOpt.id)) {
              ch.days = [...ch.days, dayOpt.id];
            }
            renderDayPills();
          });
          daysRow.append(pill);
        }
      }

      schedSelect.addEventListener("change", () => {
        ch.schedule = schedSelect.value;
        renderDayPills();
      });

      toggleCb.addEventListener("change", async () => {
        ch.enabled = toggleCb.checked;
        card.classList.toggle("notif-channel-card--active", ch.enabled);
        if (
          ch.enabled &&
          notificationService.isSupported() &&
          notificationService.getPermissionState() === "default"
        ) {
          permissionState = await notificationService.requestPermission();
        }
      });

      renderDayPills();

      const previewBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Preview",
        attrs: { type: "button", id: `settings-notif-preview-${def.id}` }
      });
      previewBtn.addEventListener("click", async () => {
        if (
          notificationService.isSupported() &&
          notificationService.getPermissionState() === "default"
        ) {
          permissionState = await notificationService.requestPermission();
        }
        const res = await notificationService.previewNotification(def.id, {
          soundOverride: soundSelect.value
        });
        showToast(
          res.deliveredSystem
            ? `Sent system & in-app preview for ${def.title}.`
            : `Preview shown in-app for ${def.title} (system notification ${permissionState}).`
        );
      });

      card.append(
        createElement("div", {
          className: "card-header",
          children: [
            createElement("label", {
              className: "checkbox-row",
              attrs: { for: `settings-notif-enabled-${def.id}` },
              children: [
                toggleCb,
                createElement("div", {
                  children: [
                    createElement("strong", { text: def.title }),
                    createElement("p", {
                      className: "card-meta",
                      text: walkingDisabled
                        ? "Walking is currently disabled in your plan."
                        : def.description
                    })
                  ]
                })
              ]
            }),
            previewBtn
          ]
        }),
        createElement("div", {
          className: "notif-channel-card__controls",
          children: [
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", {
                  className: "form-label",
                  attrs: { for: `settings-notif-time-${def.id}` },
                  text: "Time"
                }),
                timeInput
              ]
            }),
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", {
                  className: "form-label",
                  attrs: { for: `settings-notif-sched-${def.id}` },
                  text: "Schedule"
                }),
                schedSelect
              ]
            }),
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", {
                  className: "form-label",
                  attrs: { for: `settings-notif-sound-${def.id}` },
                  text: "Sound"
                }),
                soundSelect
              ]
            })
          ]
        }),
        daysRow
      );

      channelsGrid.append(card);
    }

    const saveRemindersBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Save Notification Settings",
      attrs: { type: "submit", id: "settings-save-notifs-btn" }
    });

    const reminderForm = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [
        createElement("div", {
          className: "notif-toolbar",
          children: [
            createElement("div", {
              className: "form-stack",
              children: [
                createElement("div", {
                  className: "form-group",
                  children: [
                    createElement("label", {
                      className: "form-label",
                      attrs: { for: "settings-notif-timezone" },
                      text: "Local Timezone"
                    }),
                    tzSelect
                  ]
                }),
                createElement("label", {
                  className: "checkbox-row",
                  attrs: { for: "settings-notif-sound-enabled" },
                  children: [
                    soundMasterCheck,
                    createElement("span", { text: "Play reminder sound chimes when notifications trigger" })
                  ]
                })
              ]
            }),
            permBtn
          ]
        }),
        channelsGrid,
        createElement("div", {
          className: "notice-banner",
          children: [
            createElement("span", {
              className: "notice-title",
              text: `Browser Permission: ${permissionState} · Service Worker Alerts: ${notificationService.hasServiceWorkerNotifications() ? "Supported" : "Fallback"}`
            }),
            createElement("p", {
              className: "notice-text",
              text: "Browser permissions are requested only when you enable or preview notifications. Enabled schedules fire automatically without duplicates while AVERO is open. Reliable push delivery when your browser is completely closed requires a backend Web Push server, which is not currently configured."
            })
          ]
        }),
        createElement("div", { className: "btn-group", children: [saveRemindersBtn] })
      ]
    });

    reminderForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const anyEnabled = Object.values(notifDraft.channels).some(
        (c) => c.enabled && !(c.id === "walking" && !profile.includeWalking)
      );
      if (
        anyEnabled &&
        notificationService.isSupported() &&
        notificationService.getPermissionState() === "default"
      ) {
        await notificationService.requestPermission();
      }
      saveNotificationSettings(notifDraft);
      showToast("Daily notification schedules saved.");
      render();
    });

    const reminderCard = createElement("article", {
      className: "card form-stack",
      children: [
        createElement("h2", { className: "card-title", text: "Daily Notifications & Reminders" }),
        createElement("p", {
          className: "card-meta",
          text: "Configure reminders for daily workouts, walking, stretching, weekly progress reviews, plan comfort check-ins, and motivation."
        }),
        reminderForm
      ]
    });

    // ---- 4. Data Export & Reset ----
    const backupSummary = backupService.getSummary();

    const exportBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Export Local Data (JSON)",
      attrs: { type: "button" }
    });
    exportBtn.addEventListener("click", () => {
      downloadJsonBackup(backupService.createExportPayload());
      showToast("Exported local AVERO data.");
    });

    const resetBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Reset Profile & Onboarding",
      attrs: { type: "button" }
    });
    resetBtn.addEventListener("click", () => {
      resetUserProfile();
      showToast("Profile reset. Starting onboarding.");
      if (typeof onResetOnboarding === "function") {
        onResetOnboarding();
      }
    });

    const logoutSwitchBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Log Out / Switch Account",
      attrs: { type: "button", "data-logout-btn": "settings" }
    });
    logoutSwitchBtn.addEventListener("click", async () => {
      await performSafeSignOut(async () => {
        if (!authService.getState().isAuthenticated && typeof onSignedOutLocal === "function") {
          await onSignedOutLocal();
        }
      });
    });

    const dataCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Account & Data Control" }),
        createElement("p", {
          className: "metric-sub",
          text: `Local storage keys active: ${backupSummary.keyCount}. Log out cleanly to switch accounts on this device without losing your Supabase cloud data.`
        }),
        createElement("div", {
          className: "btn-group",
          children: [
            logoutSwitchBtn,
            exportBtn,
            createElement("a", {
              className: "btn btn--secondary btn--sm",
              text: "Backup, Restore & Account Deletion",
              attrs: { href: "#backup" }
            }),
            resetBtn
          ]
        })
      ]
    });

    // ---- 5. PWA Installation Card ----
    const installState = installService.getState();
    const installBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Install AVERO",
      attrs: { type: "button" }
    });
    installBtn.addEventListener("click", async () => {
      const res = await installService.promptInstall();
      if (res.outcome === "accepted") {
        showToast("AVERO installed!");
      }
      render();
    });

    const manualGuideBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "How to Install Manually",
      attrs: { type: "button" }
    });
    manualGuideBtn.addEventListener("click", () => {
      const guide = installService.getManualInstructions();
      const closeBtn = createElement("button", {
        className: "btn btn--primary",
        text: "Done",
        attrs: { type: "button" }
      });
      const modal = openModal({
        title: "Install AVERO on Your Device",
        subtitle: "Supported browsers install AVERO as a standalone app over HTTPS.",
        body: [
          createElement("h3", { className: "card-title", text: "Android Chrome" }),
          createElement("ol", {
            className: "instruction-list",
            children: guide.androidChrome.map((step) => createElement("li", { text: step }))
          }),
          createElement("h3", { className: "card-title", text: "iPhone Safari" }),
          createElement("ol", {
            className: "instruction-list",
            children: guide.iphoneSafari.map((step) => createElement("li", { text: step }))
          })
        ],
        footerActions: [closeBtn]
      });
      closeBtn.addEventListener("click", () => modal.close());
    });

    const installCard = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("h2", { className: "card-title", text: "Install AVERO App" }),
            createElement("span", {
              className: installState.installed ? "badge" : "badge badge--muted",
              text: installState.installed
                ? "Installed"
                : installState.canPrompt
                  ? "Ready to Install"
                  : "Manual Guide"
            })
          ]
        }),
        createElement("p", {
          className: "metric-sub",
          text: installState.installed
            ? "AVERO is running in standalone app mode."
            : "Install AVERO on your home screen for quick launch and offline workout access."
        }),
        createElement("div", {
          className: "btn-group",
          children: [
            ...(installState.canPrompt ? [installBtn] : []),
            manualGuideBtn
          ]
        })
      ]
    });

    root.append(
      header,
      createElement("section", {
        className: "grid-12",
        children: [
          Object.assign(planCard, { className: `${planCard.className} col-span-6` }),
          Object.assign(walkingCard, { className: `${walkingCard.className} col-span-6` })
        ]
      }),
      createSectionHeading("Daily Notifications & Reminders"),
      reminderCard,
      createSectionHeading("Data Control & App Installation"),
      createElement("section", {
        className: "grid-12",
        children: [
          Object.assign(dataCard, { className: `${dataCard.className} col-span-6` }),
          Object.assign(installCard, { className: `${installCard.className} col-span-6` })
        ]
      }),
      createSectionHeading("Optional Hardware & Health Sync"),
      createDeviceIntegrationCard()
    );
  }

  render();
  return root;
}

