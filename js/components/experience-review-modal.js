/**
 * AVERO — Adaptive Experience & Readiness Review Modal
 * By RaynTech
 *
 * Interactive 5-question check-in used for optional Monthly reviews,
 * Halfway milestone reviews, or manual comfort checks from Workouts / Settings.
 * Never alters workout history and never auto-escalates difficulty.
 */

import { showToast } from "./toast.js";
import { openModal } from "./modal.js";
import { EXPERIENCE_LEVELS, getUserProfile } from "../services/profile.service.js";
import {
  applyConfirmedExperienceLevel,
  evaluateReadinessAnswers,
  EXPERIENCE_REVIEW_QUESTIONS,
  getDueExperienceReviews,
  getExperienceProgressSummary,
  handleMilestonePromptAction,
  recordReviewDecision
} from "../services/experience-review.service.js";
import { buildPlanPreviewForExperience } from "../services/plan-editor.service.js";
import { clearElement, createElement } from "../utils/dom.js";

/**
 * Open the interactive AVERO Readiness & Plan Review modal.
 * @param {Object} [options]
 * @param {"monthly"|"halfway"|"manual"} [options.reviewType="manual"]
 * @param {Function} [options.onPlanUpdated]
 */
export function openExperienceReviewModal({
  reviewType = "manual",
  onPlanUpdated = null
} = {}) {
  const profile = getUserProfile();
  const currentLevel = profile.experience || "Beginner";
  const answers = {
    comfort: "comfortable",
    technique: "confident",
    recovery: "energized",
    scheduleFit: "great",
    variety: "current_ok"
  };

  let step = "questions"; // "questions" | "result"
  let feedbackText = "";
  let selectedPreviewLevel = currentLevel;
  const progressSummary = getExperienceProgressSummary(profile);
  const bodyHost = createElement("div", { className: "form-stack" });
  const closeBtn = createElement("button", {
    className: "btn btn--ghost",
    text: "Close",
    attrs: { type: "button" }
  });

  const modal = openModal({
    title:
      reviewType === "halfway"
        ? "Halfway Journey Check-In"
        : reviewType === "monthly"
          ? "First-Month Plan Review"
          : "Review Experience & Plan Comfort",
    subtitle: `Current level: ${currentLevel} · ${progressSummary.completedWorkoutsCount} workouts & ${progressSummary.completedStretchingCount} stretches completed (history stays protected)`,
    body: [bodyHost],
    footerActions: [closeBtn]
  });

  closeBtn.addEventListener("click", () => modal.close());

  async function finalizeChoice(decision, selectedLevel, note = "") {
    if (decision === "keep" || selectedLevel === currentLevel) {
      await recordReviewDecision({
        reviewType,
        decision: "keep",
        previousLevel: currentLevel,
        selectedLevel: currentLevel,
        answers,
        notes: note
      });
      showToast(`Kept ${currentLevel} level — your history and current plan stay intact.`);
    } else {
      await applyConfirmedExperienceLevel({
        newLevel: selectedLevel,
        reviewType,
        answers,
        notes: note
      });
      showToast(`Confirmed switch to ${selectedLevel} — weekly schedule updated without touching workout history.`);
    }
    modal.close();
    if (typeof onPlanUpdated === "function") {
      onPlanUpdated();
    }
  }

  function renderContent() {
    clearElement(bodyHost);

    if (step === "questions") {
      bodyHost.append(
        createElement("div", {
          className: "notice-banner",
          children: [
            createElement("span", { className: "notice-title", text: "Your Real Activity Snapshot" }),
            createElement("p", {
              className: "notice-text",
              text: `${progressSummary.completedWorkoutsCount} completed workouts · ${progressSummary.completedStretchingCount} completed stretching sessions · Equipment: ${profile.equipment}`
            })
          ]
        })
      );

      for (const q of EXPERIENCE_REVIEW_QUESTIONS) {
        const optionButtons = [];
        const optWrap = createElement("div", { className: "option-list" });
        for (const opt of q.options) {
          const btn = createElement("button", {
            className: "option-card",
            attrs: {
              type: "button",
              "aria-pressed": String(answers[q.id] === opt.id)
            },
            children: [
              createElement("span", { className: "option-card__title", text: opt.label })
            ]
          });
          btn.addEventListener("click", () => {
            answers[q.id] = opt.id;
            for (const ob of optionButtons) {
              ob.setAttribute("aria-pressed", String(ob === btn));
            }
          });
          optionButtons.push(btn);
          optWrap.append(btn);
        }

        bodyHost.append(
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", { className: "form-label", text: q.question }),
              optWrap
            ]
          })
        );
      }

      const noteInput = createElement("input", {
        className: "form-control",
        attrs: {
          type: "text",
          id: "experience-review-notes",
          placeholder: "Optional: note any favorite exercises, discomfort, or schedule wishes...",
          value: feedbackText
        }
      });
      noteInput.addEventListener("input", () => {
        feedbackText = noteInput.value;
      });

      const nextBtn = createElement("button", {
        className: "btn btn--primary",
        text: "Preview Recommended Plan",
        attrs: { type: "button" }
      });
      nextBtn.addEventListener("click", () => {
        const evaluated = evaluateReadinessAnswers(answers, currentLevel);
        selectedPreviewLevel = evaluated.recommendedLevel || currentLevel;
        step = "result";
        renderContent();
      });

      bodyHost.append(
        createElement("div", {
          className: "form-group",
          children: [
            createElement("label", {
              className: "form-label",
              attrs: { for: "experience-review-notes" },
              text: "Optional Feedback Notes"
            }),
            noteInput
          ]
        }),
        createElement("div", {
          className: "btn-group",
          children: [nextBtn]
        })
      );
      return;
    }

    const result = evaluateReadinessAnswers(answers, currentLevel);
    if (!selectedPreviewLevel) {
      selectedPreviewLevel = result.recommendedLevel || currentLevel;
    }

    const previewButtonsHost = createElement("div", { className: "btn-group" });
    const schedulePreviewHost = createElement("div", { className: "card form-stack" });

    function renderSchedulePreview() {
      clearElement(previewButtonsHost);
      clearElement(schedulePreviewHost);

      for (const lvl of EXPERIENCE_LEVELS) {
        const isSelected = lvl.id === selectedPreviewLevel;
        const isCurrent = lvl.id === currentLevel;
        const isSuggested = lvl.id === result.recommendedLevel;
        const tabBtn = createElement("button", {
          className: isSelected ? "btn btn--primary btn--sm" : "btn btn--secondary btn--sm",
          text: isCurrent
            ? `${lvl.title} (Current)`
            : isSuggested
              ? `${lvl.title} (Suggested)`
              : lvl.title,
          attrs: {
            type: "button",
            "aria-pressed": String(isSelected)
          }
        });
        tabBtn.addEventListener("click", () => {
          selectedPreviewLevel = lvl.id;
          renderSchedulePreview();
        });
        previewButtonsHost.append(tabBtn);
      }

      const preview = buildPlanPreviewForExperience(selectedPreviewLevel, profile);
      schedulePreviewHost.append(
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              children: [
                createElement("span", {
                  className: "page-eyebrow",
                  text: `Schedule Preview · ${selectedPreviewLevel}`
                }),
                createElement("h3", {
                  className: "card-title",
                  text: "Proposed 7-Day Workout Preview"
                })
              ]
            }),
            createElement("span", {
              className: "badge",
              text: profile.equipment || "No equipment"
            })
          ]
        }),
        createElement("ul", {
          className: "info-list",
          children: preview.days.map((d) =>
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", {
                  className: "info-label",
                  text: `${d.shortDay} · ${d.focus}`
                }),
                createElement("span", {
                  className: "info-value",
                  text: d.isRest
                    ? "Rest & gentle mobility"
                    : d.mainExercises.length > 0
                      ? d.mainExercises
                          .slice(0, 3)
                          .map((m) => m.name)
                          .join(", ")
                      : "Light activity"
                })
              ]
            })
          )
        })
      );
    }

    renderSchedulePreview();

    const confirmSelectedBtn = createElement("button", {
      className: "btn btn--primary",
      text:
        selectedPreviewLevel === currentLevel
          ? `Keep ${currentLevel} Plan`
          : `Confirm & Apply ${selectedPreviewLevel} Plan`,
      attrs: { type: "button", id: "btn-confirm-experience-plan" }
    });
    confirmSelectedBtn.addEventListener("click", () => {
      const note = feedbackText.trim() || result.headline;
      finalizeChoice(
        selectedPreviewLevel === currentLevel
          ? "keep"
          : `change_to_${selectedPreviewLevel.toLowerCase()}`,
        selectedPreviewLevel,
        note
      );
    });

    const keepCurrentBtn = createElement("button", {
      className: "btn btn--secondary",
      text: `Stay at ${currentLevel}`,
      attrs: { type: "button", id: "btn-keep-current-experience" }
    });
    keepCurrentBtn.addEventListener("click", () => {
      finalizeChoice("keep", currentLevel, feedbackText.trim() || "User stayed at current level.");
    });

    const editPlanBtn = createElement("a", {
      className: "btn btn--ghost btn--sm",
      text: "Customize in Edit Plan",
      attrs: { href: "#edit-plan" }
    });
    editPlanBtn.addEventListener("click", async () => {
      await recordReviewDecision({
        reviewType,
        decision: "customize_plan",
        previousLevel: currentLevel,
        selectedLevel: currentLevel,
        answers,
        notes: feedbackText.trim() || "Opened Edit Plan from readiness review."
      });
      modal.close();
    });

    const backBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Back to Questions",
      attrs: { type: "button" }
    });
    backBtn.addEventListener("click", () => {
      step = "questions";
      renderContent();
    });

    bodyHost.append(
      createElement("div", {
        className: "notice-banner",
        children: [
          createElement("span", { className: "notice-title", text: result.headline }),
          createElement("p", { className: "notice-text", text: result.summary })
        ]
      }),
      createElement("p", {
        className: "card-meta",
        text: "Preview any level below. Changes are only applied after you click Confirm, and your workout history stays protected:"
      }),
      previewButtonsHost,
      schedulePreviewHost,
      createElement("div", {
        className: "btn-group",
        children: [confirmSelectedBtn, keepCurrentBtn]
      }),
      createElement("div", {
        className: "btn-group",
        children: [editPlanBtn, backBtn]
      })
    );
  }

  renderContent();
}

/**
 * Build non-intrusive Monthly / Halfway review notification cards when due.
 * Respects "Do not show beginner-to-intermediate prompt if already Experienced".
 * @param {Object} profile
 * @param {Object} [options]
 * @returns {HTMLElement[]}
 */
export function createMilestoneReviewBanners(profile, { onUpdated } = {}) {
  const dueList = getDueExperienceReviews(profile);
  if (!dueList.length) return [];

  return dueList.map((review) => {
    const card = createElement("aside", {
      className: "notice-banner mb-space-4",
      attrs: { "aria-label": `${review.type} workout plan review` }
    });

    const buttonsRow = createElement("div", { className: "btn-group mt-space-2" });

    for (const opt of review.options) {
      const btn = createElement("button", {
        className:
          opt.id === "keep"
            ? "btn btn--secondary btn--sm"
            : opt.id === "review"
              ? "btn btn--primary btn--sm"
              : "btn btn--ghost btn--sm",
        text: opt.label,
        attrs: { type: "button" }
      });

      btn.addEventListener("click", async () => {
        if (opt.id === "keep") {
          await handleMilestonePromptAction(review.type, "keep");
          showToast("Kept your current plan — nothing changed automatically.");
          card.remove();
          if (typeof onUpdated === "function") onUpdated();
        } else if (opt.id === "explore_next" || opt.id === "explore_variations") {
          await handleMilestonePromptAction(review.type, opt.id);
          window.location.hash = "#edit-plan";
        } else {
          openExperienceReviewModal({
            reviewType: review.type,
            onPlanUpdated: () => {
              card.remove();
              if (typeof onUpdated === "function") onUpdated();
            }
          });
        }
      });

      buttonsRow.append(btn);
    }

    card.append(
      createElement("span", { className: "notice-title", text: review.title }),
      createElement("p", { className: "notice-text", text: review.subtitle }),
      buttonsRow
    );
    return card;
  });
}
