/**
 * AVERO — Task Completion Celebration Popup Component
 * By RaynTech
 */

import { completionService } from "../services/completion.service.js";
import { getStoredImage, IMAGE_SLOTS } from "../services/image-storage.service.js";
import { getUserProfile } from "../services/profile.service.js";
import { resolveEffectiveAppearance } from "../services/theme.service.js";
import { createElement } from "../utils/dom.js";

/**
 * Create a clean inline SVG illustration matching the selected built-in popup style.
 * @param {string} styleId
 * @returns {SVGSVGElement}
 */
function buildStyleIllustration(styleId) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 48 48");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.4");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const addPath = (d) => {
    const p = document.createElementNS(svgNS, "path");
    p.setAttribute("d", d);
    svg.append(p);
  };

  if (styleId === "fitness_illustration") {
    addPath("M10 18v12M38 18v12M14 14v20M34 14v20M14 24h20");
    return svg;
  }

  if (styleId === "nature_motivation") {
    addPath("M6 36l11-15 8 10 5-7 12 12H6z");
    const sun = document.createElementNS(svgNS, "circle");
    sun.setAttribute("cx", "33");
    sun.setAttribute("cy", "14");
    sun.setAttribute("r", "4");
    svg.append(sun);
    return svg;
  }

  if (styleId === "minimal_success") {
    addPath("M14 25l7 7 13-14");
    return svg;
  }

  // emerald_celebration & default
  addPath("M14 25l7 7 13-14");
  addPath("M24 6v4M24 38v4M6 24h4M38 24h4M11 11l3 3M34 34l3 3M37 11l-3 3M14 34l-3 3");
  return svg;
}

/**
 * Display the celebration popup modal with dynamic task info and actions.
 * @param {Object} options
 * @param {string} options.headline
 * @param {string} options.taskLabel
 * @param {string} options.message
 * @param {string} [options.nextPrompt="Ready for your next activity?"]
 * @param {string} [options.continueLabel="Continue to Next Activity"]
 * @param {string} [options.breakLabel="Take a Break"]
 * @param {Object} [options.overridePrefs]
 * @param {string} [options.overrideCustomImage]
 * @param {string} [options.overrideBgImage]
 * @param {() => void} [options.onContinue]
 * @param {() => void} [options.onTakeBreak]
 */
export async function showCompletionPopup({
  headline = "Great work!",
  taskLabel,
  message,
  nextPrompt = "Ready for your next activity?",
  continueLabel = "Continue to Next Activity",
  breakLabel = "Take a Break",
  overridePrefs = null,
  overrideCustomImage = null,
  overrideBgImage = null,
  onContinue,
  onTakeBreak
}) {
  const previousFocus = document.activeElement;
  const prefs = overridePrefs || completionService.getPreferences();
  const profile = getUserProfile();
  const effectiveMode = resolveEffectiveAppearance(profile.appearanceMode);

  const [customImg, bgImg] = await Promise.all([
    overrideCustomImage !== null
      ? Promise.resolve(overrideCustomImage)
      : getStoredImage(IMAGE_SLOTS.POPUP_CUSTOM_IMAGE),
    overrideBgImage !== null
      ? Promise.resolve(overrideBgImage)
      : getStoredImage(IMAGE_SLOTS.POPUP_BACKGROUND)
  ]);

  const styleClassMap = {
    emerald_celebration: "celebration-modal--emerald",
    minimal_success: "celebration-modal--minimal",
    fitness_illustration: "celebration-modal--fitness",
    nature_motivation: "celebration-modal--nature",
    custom_image: ""
  };

  const modalClasses = ["celebration-modal"];
  if (styleClassMap[prefs.popupStyle]) {
    modalClasses.push(styleClassMap[prefs.popupStyle]);
  }
  if (effectiveMode === "light") {
    modalClasses.push("celebration-modal--light-scrim");
  }

  const artContainer = createElement("div", { className: "celebration-art" });
  if (prefs.popupStyle === "custom_image" && customImg) {
    artContainer.append(
      createElement("img", { attrs: { src: customImg, alt: "Celebration visual" } })
    );
  } else {
    artContainer.append(buildStyleIllustration(prefs.popupStyle));
  }

  const continueBtn = createElement("button", {
    className: "btn btn--primary",
    text: continueLabel,
    attrs: { type: "button" }
  });

  const breakBtn = createElement("button", {
    className: "btn btn--secondary",
    text: breakLabel,
    attrs: { type: "button" }
  });

  const closeIconBtn = createElement("button", {
    className: "celebration-close-btn",
    text: "×",
    attrs: { type: "button", "aria-label": "Close completion popup" }
  });

  const scrimChildren = [
    artContainer,
    createElement("h2", { className: "celebration-headline", text: headline }),
    createElement("p", { className: "celebration-task", text: taskLabel }),
    createElement("p", { className: "celebration-message", text: message }),
    createElement("p", { className: "celebration-next-hint", text: nextPrompt }),
    createElement("div", {
      className: "celebration-actions",
      children: [breakBtn, continueBtn]
    })
  ];

  const scrim = createElement("div", {
    className: "celebration-modal__scrim",
    children: scrimChildren
  });

  const alpha = Math.max(0.4, Math.min(0.95, (prefs.popupReadability ?? 75) / 100));
  scrim.style.setProperty("--popup-scrim-alpha", String(alpha));

  const modal = createElement("div", {
    className: modalClasses.join(" "),
    attrs: {
      role: "dialog",
      "aria-modal": "true",
      "aria-label": `${headline} ${taskLabel}`
    },
    children: [scrim, closeIconBtn]
  });

  if (prefs.popupAccentColor) {
    modal.style.setProperty("--color-accent", prefs.popupAccentColor);
    modal.style.setProperty("--color-accent-hover", prefs.popupAccentColor);
    modal.style.borderColor = prefs.popupAccentColor;
  }

  const chosenBg = bgImg || (prefs.popupStyle === "custom_image" ? customImg : "");
  if (chosenBg) {
    modal.style.backgroundImage = `url("${chosenBg}")`;
  }

  const backdrop = createElement("div", {
    className: "modal-backdrop",
    children: [modal]
  });

  function closePopup(triggerBreakCallback = false) {
    document.removeEventListener("keydown", handleKey);
    backdrop.remove();
    if (previousFocus && typeof previousFocus.focus === "function") {
      previousFocus.focus();
    }
    if (triggerBreakCallback && typeof onTakeBreak === "function") {
      onTakeBreak();
    }
  }

  closeIconBtn.addEventListener("click", () => {
    closePopup(false);
  });

  function handleKey(event) {
    if (event.key === "Escape") {
      closePopup(true);
    }
  }

  continueBtn.addEventListener("click", () => {
    closePopup(false);
    if (typeof onContinue === "function") {
      onContinue();
    }
  });

  breakBtn.addEventListener("click", () => {
    closePopup(true);
  });

  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) {
      closePopup(true);
    }
  });

  document.addEventListener("keydown", handleKey);
  document.body.append(backdrop);
  continueBtn.focus();

  return { close: () => closePopup(false) };
}

/**
 * Convenience helper: prepare completion (sound + deduplication) and display popup.
 */
export async function triggerCompletionCelebration({
  eventType,
  eventKey,
  taskName,
  taskLabel = "",
  nextPrompt = "Ready for your next activity?",
  continueLabel = "Continue to Next Activity",
  breakLabel = "Take a Break",
  onContinue,
  onTakeBreak
}) {
  const data = completionService.prepareCompletionCelebration({
    eventType,
    eventKey,
    taskName,
    taskLabel,
    nextPrompt
  });

  if (!data) {
    return null;
  }

  if (data.showPopup === false) {
    if (typeof onContinue === "function") {
      onContinue();
    }
    return null;
  }

  return showCompletionPopup({
    headline: data.headline,
    taskLabel: data.taskLabel,
    message: data.message,
    nextPrompt: data.nextPrompt,
    continueLabel,
    breakLabel,
    onContinue,
    onTakeBreak
  });
}

