/**
 * AVERO — Genuine 3D Flip Exercise Card Component with Lightweight Previews
 * By RaynTech
 *
 * Implements double-sided CSS 3D rotation (`rotateY(180deg)` with `preserve-3d`
 * and `backface-visibility: hidden`), separated from scroll-flip entrance via
 * `.ex-flip-card__reveal`:
 * - Front face: Lightweight posture-verified preview image (or clean honest placeholder
 *   when unavailable — NEVER eager 3D canvas auto-playback on library load), exercise
 *   name, category, difficulty/experience, required equipment, gender-matched 3D model
 *   tag, and crisp "View 3D Motion" action button.
 * - Back face: Numbered exercise instructions, equipment & support requirements,
 *   important safety notes, View Full Demonstration button, and Watch YouTube Tutorial button.
 */

import { enrichExerciseRecord } from "../data/exercise-details.js";
import { getExerciseTutorialEntry } from "../data/exercise-videos.js";
import { getSavedExerciseVideoUrl } from "../services/cloud-sync.service.js";
import { getExerciseDemonstrationSpec } from "../services/exercise-visual.service.js";
import { isFavoriteExercise, toggleFavoriteExercise } from "../services/library.service.js";
import { createElement } from "../utils/dom.js";
import { showToast } from "./toast.js";

function buildPreviewPlaceholder(ex, spec) {
  return createElement("div", {
    className: "ex-flip-card__preview-placeholder",
    attrs: { "data-preview-status": "pending" },
    children: [
      createElement("span", {
        className: "ex-flip-card__placeholder-title",
        text: ex.name
      }),
      createElement("span", {
        className: "ex-flip-card__placeholder-sub",
        text: `Preview image unavailable · Open 3D Motion (${spec.supportLabel})`
      })
    ]
  });
}

/**
 * Create an accessible interactive 3D flip card for the Exercise Library grid.
 * Strictly displays static preview photo / honest placeholder first; lazy-loads the
 * 3D humanoid demonstration only after user clicks "View 3D Motion".
 * @param {Object} rawExercise
 * @param {Object} [options]
 */
export function createExerciseFlipCard(
  rawExercise,
  {
    isAllowed = true,
    character = null,
    onViewDetails = null,
    onWatchTutorial = null,
    onAddToPlan = null,
    onFavoriteToggled = null
  } = {}
) {
  const ex = enrichExerciseRecord(rawExercise);
  let spec = getExerciseDemonstrationSpec(ex, { character });
  const tutorial = getExerciseTutorialEntry(ex.id, ex.name);
  const savedVideoUrl = getSavedExerciseVideoUrl(ex.id);
  const hasVideo = Boolean(savedVideoUrl || tutorial.verified);
  let isFav = isFavoriteExercise(ex.id);
  let flipped = false;

  const cardOuter = createElement("article", {
    className: "ex-flip-card",
    attrs: {
      "data-exercise-id": ex.id,
      "data-character": spec.character,
      "data-has-preview-image": String(Boolean(spec.hasPreviewImage))
    }
  });

  const revealFrame = createElement("div", { className: "ex-flip-card__reveal" });

  const inner = createElement("div", {
    className: "ex-flip-card__inner",
    attrs: {
      tabindex: "0",
      role: "group",
      "aria-label": `${ex.name} 3D exercise card. Click or press Enter to flip between preview overview and back instructions.`
    }
  });

  const frontFaceRef = { el: null };
  const backFaceRef = { el: null };

  function setFlipped(nextVal) {
    flipped = Boolean(nextVal);
    cardOuter.classList.toggle("is-flipped", flipped);
    if (frontFaceRef.el) frontFaceRef.el.setAttribute("aria-hidden", String(flipped));
    if (backFaceRef.el) backFaceRef.el.setAttribute("aria-hidden", String(!flipped));
  }

  inner.addEventListener("click", (e) => {
    if (e.target.closest("button, a, input, select, label")) return;
    setFlipped(!flipped);
  });

  inner.addEventListener("keydown", (e) => {
    if (e.target !== inner) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setFlipped(!flipped);
    }
  });

  // ---- FRONT FACE ----
  const favBtn = createElement("button", {
    className: "btn btn--ghost btn--sm favorite-btn",
    text: isFav ? "★" : "☆",
    attrs: {
      type: "button",
      "aria-pressed": String(isFav),
      "aria-label": `${isFav ? "Remove" : "Save"} ${ex.name} favourite`
    }
  });
  favBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    const res = await toggleFavoriteExercise(ex.id);
    isFav = res.isFavorite;
    favBtn.textContent = isFav ? "★" : "☆";
    favBtn.setAttribute("aria-pressed", String(isFav));
    showToast(isFav ? `Saved ${ex.name} to favourites.` : `Removed ${ex.name} from favourites.`);
    if (typeof onFavoriteToggled === "function") onFavoriteToggled(res);
  });

  const flipToBackBtn = createElement("button", {
    className: "btn btn--ghost btn--sm ex-flip-card__flip-hint",
    text: "Flip ↻",
    attrs: { type: "button", "aria-label": `Flip ${ex.name} card to read instructions` }
  });
  flipToBackBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setFlipped(true);
  });

  const mediaWrap = createElement("div", { className: "ex-flip-card__media" });

  if (spec.hasPreviewImage && spec.previewImage?.src) {
    const previewImg = createElement("img", {
      className: "ex-flip-card__preview-img",
      attrs: {
        src: spec.previewImage.src,
        alt: spec.previewImage.label || `${ex.name} posture preview`,
        loading: "lazy",
        decoding: "async",
        width: "320",
        height: "190"
      }
    });
    previewImg.addEventListener("error", () => {
      previewImg.remove();
      cardOuter.setAttribute("data-has-preview-image", "false");
      if (!mediaWrap.querySelector(".ex-flip-card__preview-placeholder")) {
        mediaWrap.prepend(buildPreviewPlaceholder(ex, spec));
      }
    });
    mediaWrap.append(previewImg);
  } else {
    mediaWrap.append(buildPreviewPlaceholder(ex, spec));
  }

  const modelBadge = createElement("span", {
    className: "ex-flip-card__media-badge",
    text: spec.hasPreviewImage
      ? `Preview · ${spec.characterBadge}`
      : `3D Motion Ready · ${spec.characterBadge}`
  });
  mediaWrap.append(modelBadge);

  if (spec.supportType !== "none") {
    mediaWrap.append(
      createElement("span", {
        className: "ex-3d-support-chip",
        text: spec.supportLabel
      })
    );
  }

  const viewMotionBtn = createElement("button", {
    className: "btn btn--primary btn--sm",
    text: "View 3D Motion",
    attrs: {
      type: "button",
      "data-action": "view-3d-motion",
      "aria-label": `View 3D Motion demonstration for ${ex.name}`
    }
  });
  viewMotionBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (typeof onViewDetails === "function") onViewDetails(ex);
    else window.location.hash = `#exercise-details/${encodeURIComponent(ex.id)}`;
  });

  const addPlanFrontBtn = createElement("button", {
    className: "btn btn--secondary btn--sm",
    text: "+ Plan",
    attrs: { type: "button", "aria-label": `Add ${ex.name} to plan` }
  });
  addPlanFrontBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (typeof onAddToPlan === "function") onAddToPlan(ex);
  });

  const frontFace = createElement("div", {
    className: "ex-flip-card__face ex-flip-card__face--front",
    attrs: { "aria-hidden": "false" },
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("div", {
            className: "tag-list",
            children: [
              createElement("span", { className: "badge", text: ex.difficulty }),
              createElement("span", {
                className: "badge badge--muted",
                text: ex.muscleGroupCategory || ex.category
              })
            ]
          }),
          createElement("div", {
            className: "btn-group",
            children: [favBtn, flipToBackBtn]
          })
        ]
      }),
      mediaWrap,
      createElement("div", {
        className: "form-stack",
        children: [
          createElement("h3", { className: "card-title", text: ex.name }),
          createElement("div", {
            className: "tag-list",
            children: [
              createElement("span", {
                className: "badge badge--muted",
                text: `Equipment: ${ex.requiredEquipmentLabel || ex.equipmentTier}`
              }),
              createElement("span", {
                className: isAllowed ? "badge" : "badge badge--muted",
                text: isAllowed ? spec.supportLabel : "Gear Not Owned"
              })
            ]
          }),
          createElement("p", {
            className: "ex-flip-card__desc",
            text: ex.movementExplanation || ex.safetyGuidance
          })
        ]
      }),
      createElement("div", {
        className: "ex-flip-card__actions",
        children: [
          viewMotionBtn,
          addPlanFrontBtn,
          createElement("span", {
            className: "ex-flip-card__flip-hint",
            text: "Tap card to flip ↻"
          })
        ]
      })
    ]
  });

  // ---- BACK FACE ----
  const flipBackBtn = createElement("button", {
    className: "btn btn--ghost btn--sm",
    text: "Front ↺",
    attrs: { type: "button", "aria-label": `Flip ${ex.name} back to front` }
  });
  flipBackBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setFlipped(false);
  });

  const viewFullDemoBtn = createElement("button", {
    className: "btn btn--primary btn--sm",
    text: "View Full Demonstration",
    attrs: { type: "button" }
  });
  viewFullDemoBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (typeof onViewDetails === "function") onViewDetails(ex);
    else window.location.hash = `#exercise-details/${encodeURIComponent(ex.id)}`;
  });

  const watchYoutubeBtn = createElement("button", {
    className: "btn btn--secondary btn--sm",
    text: hasVideo ? "Watch YouTube Tutorial" : "YouTube Tutorial Info",
    attrs: { type: "button" }
  });
  watchYoutubeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (typeof onWatchTutorial === "function") onWatchTutorial(ex);
    else if (typeof onViewDetails === "function") onViewDetails(ex);
  });

  const backFace = createElement("div", {
    className: "ex-flip-card__face ex-flip-card__face--back",
    attrs: { "aria-hidden": "true" },
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("div", {
            children: [
              createElement("h3", { className: "card-title", text: ex.name }),
              createElement("p", {
                className: "card-meta",
                text: `Support: ${spec.supportLabel} · Gear: ${ex.requiredEquipmentLabel}`
              })
            ]
          }),
          flipBackBtn
        ]
      }),
      createElement("ol", {
        className: "ex-flip-card__steps",
        children: (ex.instructions || []).slice(0, 4).map((step) =>
          createElement("li", { text: step })
        )
      }),
      createElement("div", {
        className: "ex-flip-card__safety",
        text: `Safety Note: ${ex.safetyGuidance}`
      }),
      createElement("div", {
        className: "ex-flip-card__actions",
        children: [viewFullDemoBtn, watchYoutubeBtn]
      })
    ]
  });

  frontFaceRef.el = frontFace;
  backFaceRef.el = backFace;

  inner.append(frontFace, backFace);
  revealFrame.append(inner);
  cardOuter.append(revealFrame);

  function updateCharacter(nextCharacter) {
    spec = getExerciseDemonstrationSpec(ex, { character: nextCharacter });
    cardOuter.setAttribute("data-character", spec.character);
    modelBadge.textContent = spec.hasPreviewImage
      ? `Preview · ${spec.characterBadge}`
      : `3D Motion Ready · ${spec.characterBadge}`;
  }

  if (!character && typeof window !== "undefined" && typeof window.addEventListener === "function") {
    const onCharChanged = (evt) => {
      updateCharacter(evt?.detail?.character || null);
    };
    window.addEventListener("avero:character-changed", onCharChanged);
  }

  return {
    element: cardOuter,
    flip: setFlipped,
    isFlipped: () => flipped,
    updateCharacter
  };
}
