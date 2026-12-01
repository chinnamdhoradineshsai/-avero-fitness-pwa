/**
 * AVERO — Data Backup, Restore & Account Deletion Page
 * By RaynTech
 */

import { authService } from "../auth/auth.service.js";
import { performSafeSignOut } from "../auth/auth.ui.js";
import { createSectionHeading } from "../components/card.js";
import { createFormField, setFieldError } from "../components/forms.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { backupService } from "../services/backup.service.js";
import {
  deleteCloudUserData,
  getLocalWorkoutHistory,
  inspectCloudDataPresence
} from "../services/cloud-sync.service.js";
import { resetUserProfile } from "../services/profile.service.js";
import { clearAllStoredImages } from "../services/image-storage.service.js";
import { getAllWalkingLogs } from "../services/walking.service.js";
import { clearElement, createElement } from "../utils/dom.js";

function downloadBackupFile(payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `avero-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Render the Data Backup, Restore & Account Deletion Page.
 * @param {Object} [callbacks]
 * @param {() => void} [callbacks.onDataChanged]
 * @param {() => void} [callbacks.onAccountDeleted]
 */
export function renderBackupPage({ onDataChanged, onAccountDeleted, onSignedOutLocal } = {}) {
  const root = createElement("div", { className: "form-stack" });

  async function render() {
    clearElement(root);
    const authState = authService.getState();
    const localHistory = getLocalWorkoutHistory();
    const localWalking = getAllWalkingLogs();
    const cloudPresence = await inspectCloudDataPresence();

    const header = createElement("section", {
      className: "page-header",
      children: [
        createElement("span", { className: "page-eyebrow", text: "Data Portability & Control" }),
        createElement("h1", { text: "Backup, Restore & Account" }),
        createElement("p", {
          className: "page-subtitle",
          text: "Export your AVERO records, restore from a verified JSON backup, or permanently delete your stored data."
        })
      ]
    });

    // ---- 1. Local vs Cloud Storage Status ----
    const statusCard = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("h2", { className: "card-title", text: "Where Your Data Lives" }),
            createElement("span", {
              className: authState.isAuthenticated ? "badge" : "badge badge--muted",
              text: authState.isAuthenticated ? "Local + Supabase Cloud" : "Current Device Only"
            })
          ]
        }),
        createElement("ul", {
          className: "info-list",
          children: [
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "On This Device" }),
                createElement("span", {
                  className: "info-value",
                  text: `${localHistory.length} workout(s) · ${Object.keys(localWalking).length} walking day(s)`
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Supabase Cloud Account" }),
                createElement("span", {
                  className: "info-value",
                  text: !authState.isAuthenticated
                    ? "Not signed in (local-only mode)"
                    : cloudPresence.error
                      ? cloudPresence.error
                      : `${cloudPresence.workoutCount} workout(s) · ${cloudPresence.walkingCount} walking day(s)`
                })
              ]
            })
          ]
        })
      ]
    });

    // ---- 2. Export Backup ----
    const exportBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Download JSON Backup",
      attrs: { type: "button" }
    });
    exportBtn.addEventListener("click", () => {
      const payload = backupService.createExportPayload();
      downloadBackupFile(payload);
      showToast("Downloaded AVERO JSON backup.");
    });

    const exportCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Export Data" }),
        createElement("p", {
          className: "metric-sub",
          text: "Downloads a versioned JSON snapshot (profile, preferences, workout history, walking logs, achievements, and saved video links)."
        }),
        createElement("div", { className: "btn-group", children: [exportBtn] })
      ]
    });

    // ---- 3. Import & Restore Backup ----
    const fileInput = createElement("input", {
      className: "file-input",
      attrs: {
        type: "file",
        accept: ".json,application/json",
        "aria-label": "Select AVERO JSON backup file"
      }
    });
    const importErrorEl = createElement("p", {
      className: "form-error",
      attrs: { role: "alert" }
    });
    const reviewContainer = createElement("div");

    fileInput.addEventListener("change", async () => {
      clearElement(reviewContainer);
      importErrorEl.textContent = "";
      const file = fileInput.files?.[0];
      if (!file) return;

      const text = await file.text();
      const validation = backupService.validateBackup(text);
      if (!validation.valid) {
        importErrorEl.textContent = validation.error;
        return;
      }

      const conflicts = await backupService.inspectRestoreConflicts();
      const { summary, payload } = validation;

      const conflictNotices = [];
      if (conflicts.hasLocalData) {
        conflictNotices.push(
          `Current device already has ${conflicts.localWorkoutCount} workout(s) and ${conflicts.localWalkingCount} walking day(s). Importing will replace local device records.`
        );
      }
      if (conflicts.authenticated && conflicts.hasCloudData) {
        conflictNotices.push(
          `Your Supabase cloud account also contains ${conflicts.workoutCount} workout(s) and ${conflicts.walkingCount} walking day(s). Choose carefully whether to overwrite cloud data or keep cloud data untouched.`
        );
      }

      const confirmCloudCheck = createElement("input", {
        attrs: { type: "checkbox", id: "restore-sync-cloud" }
      });
      confirmCloudCheck.checked = false; // Never silently overwrite cloud data

      const restoreBtn = createElement("button", {
        className: "btn btn--primary btn--sm",
        text: "Confirm & Restore Backup",
        attrs: { type: "button" }
      });
      const cancelImportBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Cancel",
        attrs: { type: "button" }
      });

      cancelImportBtn.addEventListener("click", () => {
        fileInput.value = "";
        clearElement(reviewContainer);
      });

      restoreBtn.addEventListener("click", async () => {
        restoreBtn.disabled = true;
        restoreBtn.textContent = "Restoring...";
        const result = await backupService.applyBackup(payload, {
          syncToCloud: conflicts.authenticated && confirmCloudCheck.checked
        });
        if (!result.ok) {
          showToast(result.error || "Cloud sync failed during restore.", "error");
        } else {
          showToast("Backup restored successfully.");
        }
        fileInput.value = "";
        if (typeof onDataChanged === "function") onDataChanged();
        render();
      });

      const reviewChildren = [
        createElement("h3", { className: "card-title", text: "Review Backup Contents" }),
        createElement("ul", {
          className: "info-list",
          children: [
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Profile Name" }),
                createElement("span", { className: "info-value", text: summary.profileName })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Workouts" }),
                createElement("span", {
                  className: "info-value",
                  text: String(summary.workoutCount)
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Walking Days" }),
                createElement("span", {
                  className: "info-value",
                  text: String(summary.walkingDaysCount)
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Achievements" }),
                createElement("span", {
                  className: "info-value",
                  text: String(summary.achievementsCount)
                })
              ]
            })
          ]
        })
      ];

      if (conflictNotices.length > 0) {
        reviewChildren.push(
          createElement("div", {
            className: "notice-banner",
            children: [
              createElement("span", { className: "notice-title", text: "Data Conflict Notice" }),
              ...conflictNotices.map((msg) =>
                createElement("p", { className: "notice-text", text: msg })
              )
            ]
          })
        );
      }

      if (conflicts.authenticated) {
        reviewChildren.push(
          createElement("label", {
            className: "checkbox-row",
            attrs: { for: "restore-sync-cloud" },
            children: [
              confirmCloudCheck,
              createElement("span", {
                text: "Also replace my Supabase cloud records with this backup (unchecked = restore to this device only)."
              })
            ]
          })
        );
      }

      reviewChildren.push(
        createElement("div", {
          className: "btn-group",
          children: [restoreBtn, cancelImportBtn]
        })
      );

      reviewContainer.append(
        createElement("div", {
          className: "form-stack mt-space-4",
          children: reviewChildren
        })
      );
    });

    const importCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Import & Restore" }),
        createElement("p", {
          className: "metric-sub",
          text: "Select a previously exported AVERO JSON backup file to review its contents before restoring."
        }),
        fileInput,
        importErrorEl,
        reviewContainer
      ]
    });

    // ---- 4. Account & Data Deletion ----
    const deleteBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Delete My Data & Account...",
      attrs: { type: "button" }
    });
    deleteBtn.addEventListener("click", () =>
      openDeletionModal(authState.isAuthenticated, onAccountDeleted)
    );

    const signOutBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Log Out / Switch Account",
      attrs: { type: "button", "data-logout-btn": "backup" }
    });
    signOutBtn.addEventListener("click", async () => {
      await performSafeSignOut(async () => {
        if (!authService.getState().isAuthenticated && typeof onSignedOutLocal === "function") {
          await onSignedOutLocal();
          return;
        }
        render();
      });
    });

    const deletionCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Account & Data Deletion" }),
        createElement("p", {
          className: "metric-sub",
          text: "Review what is stored and permanently delete your AVERO records. For security, removing a Supabase login identity requires a server-side Edge Function."
        }),
        createElement("div", {
          className: "btn-group",
          children: [
            deleteBtn,
            signOutBtn
          ]
        })
      ]
    });

    root.append(
      header,
      statusCard,
      createSectionHeading("Backup & Restore"),
      createElement("section", {
        className: "card-grid card-grid--two",
        children: [exportCard, importCard]
      }),
      deletionCard
    );
  }

  function openDeletionModal(isAuthenticated, onDeletedCallback) {
    const confirmField = createFormField({
      id: "delete-confirm-input",
      label: "Type DELETE to confirm permanent data removal",
      type: "text",
      placeholder: "DELETE"
    });

    const cancelBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Cancel",
      attrs: { type: "button" }
    });

    const confirmDeleteBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Confirm Deletion",
      attrs: { type: "button" }
    });

    const modal = openModal({
      title: "Delete Your AVERO Data",
      subtitle: "This action cannot be undone without a JSON backup.",
      body: [
        createElement("p", {
          text: "The following data will be permanently removed from this device" +
            (isAuthenticated ? " and from your Supabase application tables:" : ":")
        }),
        createElement("ul", {
          className: "instruction-list",
          children: [
            createElement("li", { text: "Profile name, experience, equipment, and safety status" }),
            createElement("li", { text: "Plan duration, daily availability, walking goals, and reminders" }),
            createElement("li", { text: "Workout history, walking logs, achievements, and saved video links" })
          ]
        }),
        ...(isAuthenticated
          ? [
              createElement("div", {
                className: "notice-banner",
                children: [
                  createElement("span", {
                    className: "notice-title",
                    text: "Server-Side Auth Identity Notice"
                  }),
                  createElement("p", {
                    className: "notice-text",
                    text: "AVERO deletes all of your application rows via Row Level Security and signs you out. Deleting the Supabase auth.users account entry itself requires a server-side Edge Function using admin privileges, which are never exposed in frontend code."
                  })
                ]
              })
            ]
          : []),
        confirmField.group
      ],
      footerActions: [cancelBtn, confirmDeleteBtn]
    });

    cancelBtn.addEventListener("click", () => modal.close());

    confirmDeleteBtn.addEventListener("click", async () => {
      if (confirmField.input.value.trim() !== "DELETE") {
        setFieldError(
          confirmField.input,
          confirmField.errorEl,
          "Please type DELETE in uppercase to confirm."
        );
        return;
      }

      confirmDeleteBtn.disabled = true;
      confirmDeleteBtn.textContent = "Deleting...";

      if (isAuthenticated) {
        const cloudRes = await deleteCloudUserData();
        if (!cloudRes.ok) {
          confirmDeleteBtn.disabled = false;
          confirmDeleteBtn.textContent = "Confirm Deletion";
          showToast(cloudRes.error || "Unable to delete cloud data.", "error");
          return;
        }
        await authService.signOut();
      }

      backupService.resetAllData();
      resetUserProfile();
      await clearAllStoredImages();
      modal.close();
      showToast("Your AVERO application data has been deleted.");

      if (typeof onDeletedCallback === "function") {
        onDeletedCallback();
      }
    });
  }

  render();
  return root;
}

