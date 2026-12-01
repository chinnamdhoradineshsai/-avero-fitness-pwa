/**
 * AVERO — Click-to-Play Lazy-Loaded Interactive 3D Demonstration Component
 * By RaynTech
 *
 * - Lazy-loads Three.js WebGL + .glb humanoids + AnimationMixer dynamically ONLY when opened
 *   via "View 3D Motion" or Exercise Details (never preloaded on page boot).
 * - Automatically falls back to the 2D perspective humanoid engine (exercise-3d-model.js)
 *   if WebGL is unavailable, mocked, or experiences context loss.
 * - Starts paused at Stage 1 (Starting Position) — NEVER auto-plays on load.
 * - Provides Play/Pause, Replay, Reset-to-Start, 5 Movement Stages (Prev/Next/Step pills),
 *   360-degree drag/orbit + pinch/wheel/button Zoom In/Out, Camera Angle Presets, and
 *   strict GPU/DOM resource cleanup on `.destroy()`.
 */

import { getExerciseDemonstrationSpec } from "../services/exercise-visual.service.js";
import { clearElement, createElement } from "../utils/dom.js";

let cachedWebGLModule = null;
let cachedCanvas2DModule = null;

async function loadWebGLStageModule() {
  if (!cachedWebGLModule) {
    cachedWebGLModule = await import("./exercise-webgl-stage.js");
  }
  return cachedWebGLModule;
}

async function load3DRendererEngine() {
  if (!cachedCanvas2DModule) {
    cachedCanvas2DModule = await import("./exercise-3d-model.js");
  }
  return cachedCanvas2DModule;
}

function interpolatePoseLocal(poseA, poseB, t) {
  const out = {};
  for (const key of Object.keys(poseA)) {
    const a = poseA[key];
    const b = poseB[key];
    if (!a || !b) continue;
    out[key] = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }
  return out;
}

function prefersReducedMotionNow() {
  const sysReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const userOff =
    typeof document !== "undefined" &&
    document.body?.classList?.contains("avero-animations-off");
  return Boolean(sysReduced || userOff);
}

/**
 * Create an interactive click-to-play 3D Exercise Demonstration viewer.
 * @param {Object} exercise Enriched exercise record
 * @param {Object} [options]
 * @param {"full"|"compact"} [options.variant="full"]
 * @param {string|null} [options.character=null]
 */
export function createExerciseDemonstration(
  exercise,
  { variant = "full", character = null } = {}
) {
  let spec = getExerciseDemonstrationSpec(exercise, { character });
  const reducedMotion = prefersReducedMotionNow();

  // Strictly click-to-play: start paused at Stage 1 (Starting Position) cleanly.
  let isPlaying = false;
  let activeStepIndex = 0;
  let animClock = 0;
  let yaw = spec.defaultAngle === "front" ? 0.16 : spec.defaultAngle === "side" ? -1.42 : -0.78;
  const pitch = -0.18;
  let canvasZoom = 1.0;
  let rafId = null;
  let reducedTimerId = null;
  let visibilityObserver = null;
  let isVisible = true;
  let disposed = false;

  const container = createElement("section", {
    className: "ex-demo",
    attrs: {
      "aria-label": `${spec.exerciseName} ${spec.characterLabel || "3D"} visual demonstration`,
      "data-character": spec.character,
      "data-has-interactive-3d": String(Boolean(spec.hasInteractive3D)),
      "data-engine": "pending"
    }
  });

  const statusPill = createElement("span", {
    className: "badge",
    text: spec.hasInteractive3D
      ? "Paused · Stage 1 Starting Position"
      : "Interactive 3D Demonstration Unavailable"
  });
  const stage = createElement("div", { className: "ex-demo__stage" });
  const controlsBar = createElement("div", { className: "ex-demo__controls" });
  const stageNavBar = createElement("div", { className: "ex-demo__nav-controls" });
  const stepsBar = createElement("div", { className: "ex-demo__steps-bar" });
  const phaseNote = createElement("div", { className: "ex-demo__phase-note" });
  const phasesStrip = createElement("div", { className: "ex-demo__phases-strip" });

  let canvas = null;
  let ctx = null;
  let badgeEl = null;
  let engineRef = cachedCanvas2DModule;
  let webglStage = null;
  let touchedByWebGL = false;
  let stageRenderToken = 0;

  function stopLoop() {
    if (rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (reducedTimerId !== null && typeof clearInterval === "function") {
      clearInterval(reducedTimerId);
      reducedTimerId = null;
    }
  }

  function renderCanvas2DAtPhase(progress) {
    if (disposed || webglStage || !canvas || !ctx || !engineRef?.drawHumanoid3DScene) return;
    const total = spec.frames.length;
    const exactIdx = Math.max(0, Math.min(total - 1, Math.floor(progress * total)));
    const nextIdx = (exactIdx + 1) % total;
    const localT = (progress * total) % 1;
    const pose =
      isPlaying && !prefersReducedMotionNow()
        ? interpolatePoseLocal(spec.frames[exactIdx].pose, spec.frames[nextIdx].pose, localT)
        : spec.frames[activeStepIndex].pose;

    engineRef.drawHumanoid3DScene(ctx, canvas.width, canvas.height, pose, {
      yaw,
      pitch,
      scale: canvasZoom,
      spec,
      animPhase: progress,
      compact: variant === "compact",
      character: spec.character
    });
  }

  function tick2D() {
    if (disposed || webglStage || !isVisible || !isPlaying) {
      rafId = null;
      return;
    }
    animClock = (animClock + 0.0045) % 1;
    const newStep = Math.floor(animClock * spec.frames.length);
    if (newStep !== activeStepIndex) {
      activeStepIndex = newStep;
      syncStepSelectionUi();
    }
    renderCanvas2DAtPhase(animClock);

    if (typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(tick2D);
    } else {
      rafId = null;
    }
  }

  function startLoopOrSync() {
    stopLoop();
    if (disposed || !spec.hasInteractive3D) return;
    if (webglStage) {
      if (isPlaying && isVisible) {
        if (prefersReducedMotionNow()) {
          webglStage.pause();
          reducedTimerId = window.setInterval(() => {
            if (disposed || !webglStage || !isPlaying || !isVisible) return;
            activeStepIndex = (activeStepIndex + 1) % spec.frames.length;
            syncStepSelectionUi();
            webglStage.setStageIndex(activeStepIndex);
          }, 1400);
        } else {
          webglStage.play();
        }
      } else {
        webglStage.pause();
      }
      return;
    }

    if (!engineRef) {
      mountCanvas2DFallback();
      return;
    }
    renderCanvas2DAtPhase(isPlaying ? animClock : activeStepIndex / spec.frames.length);
    if (!isPlaying || !isVisible) return;

    if (prefersReducedMotionNow()) {
      reducedTimerId = window.setInterval(() => {
        if (disposed || !isPlaying || !isVisible) return;
        activeStepIndex = (activeStepIndex + 1) % spec.frames.length;
        animClock = activeStepIndex / spec.frames.length;
        syncStepSelectionUi();
        renderCanvas2DAtPhase(animClock);
      }, 1400);
    } else if (typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(tick2D);
    }
  }

  async function mountCanvas2DFallback() {
    if (disposed || !spec.hasInteractive3D) return;
    container.setAttribute("data-engine", "canvas2d");

    if (touchedByWebGL && canvas) {
      // Fresh canvas required if a WebGL context previously touched the old canvas element
      const freshCanvas = createElement("canvas", {
        className: "ex-demo__canvas",
        attrs: {
          width: "560",
          height: "380",
          role: "img",
          "data-character": spec.character,
          "aria-label": `${spec.exerciseName} ${spec.characterLabel || "3D humanoid"} interactive demonstration`
        }
      });
      if (typeof stage.replaceChild === "function") {
        stage.replaceChild(freshCanvas, canvas);
      } else if (typeof stage.replaceChildren === "function") {
        stage.replaceChildren(
          freshCanvas,
          badgeEl,
          createElement("span", {
            className: "ex-demo__support-pill",
            text: `Support: ${spec.supportLabel}`
          })
        );
      }
      canvas = freshCanvas;
      touchedByWebGL = false;
    }

    ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
    if (badgeEl) {
      badgeEl.textContent = `${spec.characterBadge || "3D Humanoid"} · Drag to rotate`;
    }

    if (canvas && canvas.getAttribute("data-bound-2d") !== "1") {
      canvas.setAttribute("data-bound-2d", "1");
      let dragging = false;
      let lastX = 0;
      canvas.addEventListener("pointerdown", (e) => {
        dragging = true;
        lastX = e.clientX;
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!dragging || webglStage) return;
        const delta = e.clientX - lastX;
        lastX = e.clientX;
        yaw += delta * 0.012;
        renderCanvas2DAtPhase(isPlaying ? animClock : activeStepIndex / spec.frames.length);
      });
      canvas.addEventListener("pointerup", () => {
        dragging = false;
      });
      canvas.addEventListener("pointerleave", () => {
        dragging = false;
      });
    }

    if (!engineRef) {
      engineRef = await load3DRendererEngine();
    }
    if (disposed || webglStage) return;
    startLoopOrSync();
  }

  async function initStageRenderer(token) {
    if (disposed || token !== stageRenderToken) return;

    const hasWindowWebGL =
      typeof window !== "undefined" && typeof window.WebGLRenderingContext !== "undefined";

    if (hasWindowWebGL) {
      try {
        const mod = await loadWebGLStageModule();
        if (disposed || token !== stageRenderToken) return;
        if (mod.isWebGLAvailable()) {
          touchedByWebGL = true;
          if (badgeEl) {
            badgeEl.textContent = `Loading 3D ${spec.characterLabel || "Model"}...`;
          }
          const created = await mod.createWebGLHumanoidStage({
            canvas,
            exercise,
            spec,
            character: spec.character,
            onStageProgress: (normTime, nearestIdx) => {
              if (disposed) return;
              animClock = normTime;
              if (nearestIdx !== activeStepIndex) {
                activeStepIndex = nearestIdx;
                syncStepSelectionUi();
              }
            },
            onContextLost: () => {
              if (disposed) return;
              if (webglStage) {
                webglStage.dispose();
                webglStage = null;
              }
              mountCanvas2DFallback();
            }
          });
          if (disposed || token !== stageRenderToken) {
            created.dispose();
            return;
          }
          webglStage = created;
          container.setAttribute("data-engine", "webgl");
          if (badgeEl) {
            badgeEl.textContent = `${spec.characterBadge || "3D Humanoid"} · Drag to orbit · Scroll to zoom`;
          }
          webglStage.setStageIndex(activeStepIndex);
          if (isPlaying && isVisible) startLoopOrSync();
          return;
        }
      } catch (err) {
        if (webglStage) {
          webglStage.dispose();
          webglStage = null;
        }
        // Automatic fallback to Canvas 2D renderer on WebGL initialization failure
      }
    }

    await mountCanvas2DFallback();
  }

  function play() {
    if (disposed || !spec.hasInteractive3D) return;
    isPlaying = true;
    syncControlsAndStageUi();
    startLoopOrSync();
  }

  function pause() {
    isPlaying = false;
    stopLoop();
    syncControlsAndStageUi();
    if (webglStage) {
      webglStage.pause();
    } else {
      renderCanvas2DAtPhase(activeStepIndex / spec.frames.length);
    }
  }

  function resetToStart() {
    isPlaying = false;
    stopLoop();
    activeStepIndex = 0;
    animClock = 0;
    syncControlsAndStageUi();
    if (webglStage) {
      webglStage.setStageIndex(0);
    } else {
      renderCanvas2DAtPhase(0);
    }
  }

  function replay() {
    if (disposed || !spec.hasInteractive3D) return;
    activeStepIndex = 0;
    animClock = 0;
    isPlaying = true;
    syncControlsAndStageUi();
    if (webglStage) {
      webglStage.setStageIndex(0);
    }
    startLoopOrSync();
  }

  function goToStage(idx) {
    isPlaying = false;
    stopLoop();
    const total = spec.frames.length;
    activeStepIndex = ((idx % total) + total) % total;
    animClock = activeStepIndex / total;
    syncControlsAndStageUi();
    if (webglStage) {
      webglStage.setStageIndex(activeStepIndex);
    } else {
      renderCanvas2DAtPhase(animClock);
    }
  }

  function prevStep() {
    goToStage(activeStepIndex - 1);
  }

  function nextStep() {
    goToStage(activeStepIndex + 1);
  }

  function syncStepSelectionUi() {
    const total = spec.frames.length;
    const activeFrame = spec.frames[activeStepIndex] || spec.frames[0];
    statusPill.textContent = !spec.hasInteractive3D
      ? "Interactive 3D Demonstration Unavailable"
      : isPlaying
        ? `Playing · Stage ${activeFrame.stepNumber} of ${total}`
        : activeStepIndex === 0
          ? "Paused · Stage 1 Starting Position"
          : `Paused · Stage ${activeFrame.stepNumber} of ${total}`;

    clearElement(phaseNote);
    phaseNote.append(
      createElement("strong", {
        text: `Stage ${activeFrame.stepNumber} of ${total}: ${activeFrame.label}`
      }),
      createElement("p", { className: "metric-sub", text: activeFrame.instructionText }),
      createElement("p", {
        className: "card-meta",
        text: `Direction: ${spec.directionLabel} · Posture: ${spec.postureReminder}`
      })
    );

    Array.from(stepsBar.children).forEach((btn, i) => {
      btn.setAttribute("aria-pressed", String(i === activeStepIndex));
    });
    Array.from(phasesStrip.children).forEach((card, i) => {
      card.classList.toggle("ex-demo__phase-card--active", i === activeStepIndex);
    });
  }

  function syncControlsAndStageUi() {
    const playPauseBtn = controlsBar.querySelector('[data-demo-ctrl="play-pause"]');
    if (playPauseBtn) {
      playPauseBtn.textContent = isPlaying ? "Pause" : "Play 3D Motion";
      playPauseBtn.setAttribute("aria-pressed", String(isPlaying));
    }
    syncStepSelectionUi();
  }

  function renderStage() {
    stopLoop();
    if (webglStage) {
      webglStage.dispose();
      webglStage = null;
    }
    clearElement(stage);

    if (!spec.hasInteractive3D || !Array.isArray(spec.frames) || spec.frames.length === 0) {
      stage.append(
        createElement("div", {
          className: "ex-demo__unavailable",
          children: [
            createElement("strong", { text: "Interactive 3D Demonstration Not Available Yet" }),
            createElement("p", {
              className: "metric-sub",
              text: "A true interactive 3D motion sequence is not available for this exercise yet. Review the preview photo, step-by-step instructions, and YouTube Tutorial tab."
            })
          ]
        })
      );
      return;
    }

    canvas = createElement("canvas", {
      className: "ex-demo__canvas",
      attrs: {
        width: "560",
        height: "380",
        role: "img",
        "data-character": spec.character,
        "aria-label": `${spec.exerciseName} ${spec.characterLabel || "3D humanoid"} interactive demonstration`
      }
    });
    ctx = null;

    badgeEl = createElement("span", {
      className: "ex-demo__badge",
      text: `${spec.characterBadge || "3D Humanoid"} · Drag to orbit`
    });

    stage.append(
      canvas,
      badgeEl,
      createElement("span", {
        className: "ex-demo__support-pill",
        text: `Support: ${spec.supportLabel}`
      })
    );

    stageRenderToken += 1;
    initStageRenderer(stageRenderToken);
  }

  function renderAllUi() {
    clearElement(controlsBar);
    const playPauseBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: isPlaying ? "Pause" : "Play 3D Motion",
      attrs: {
        type: "button",
        id: "demo-play-btn",
        "data-demo-ctrl": "play-pause",
        "aria-pressed": String(isPlaying)
      }
    });
    playPauseBtn.addEventListener("click", () => {
      if (isPlaying) pause();
      else play();
    });

    const replayBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Replay",
      attrs: { type: "button", "data-demo-ctrl": "replay" }
    });
    replayBtn.addEventListener("click", replay);

    const resetBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Reset to Start",
      attrs: { type: "button", "data-demo-ctrl": "reset" }
    });
    resetBtn.addEventListener("click", resetToStart);

    const angleButtons = [
      { label: "3/4 View", preset: "threeQuarter", yaw: -0.78 },
      { label: "Side View", preset: "side", yaw: -1.45 },
      { label: "Front View", preset: "front", yaw: 0.14 }
    ].map((ang) => {
      const ab = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: ang.label,
        attrs: { type: "button", "data-demo-angle": ang.preset }
      });
      ab.addEventListener("click", () => {
        if (webglStage) {
          webglStage.setCameraPreset(ang.preset);
        } else {
          yaw = ang.yaw;
          renderCanvas2DAtPhase(isPlaying ? animClock : activeStepIndex / spec.frames.length);
        }
      });
      return ab;
    });

    const zoomInBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Zoom +",
      attrs: { type: "button", "data-demo-ctrl": "zoom-in", "aria-label": "Zoom in 3D view" }
    });
    zoomInBtn.addEventListener("click", () => {
      if (webglStage) {
        webglStage.zoomIn();
      } else {
        canvasZoom = Math.min(1.5, canvasZoom + 0.14);
        renderCanvas2DAtPhase(isPlaying ? animClock : activeStepIndex / spec.frames.length);
      }
    });

    const zoomOutBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Zoom −",
      attrs: { type: "button", "data-demo-ctrl": "zoom-out", "aria-label": "Zoom out 3D view" }
    });
    zoomOutBtn.addEventListener("click", () => {
      if (webglStage) {
        webglStage.zoomOut();
      } else {
        canvasZoom = Math.max(0.7, canvasZoom - 0.14);
        renderCanvas2DAtPhase(isPlaying ? animClock : activeStepIndex / spec.frames.length);
      }
    });

    const resetCamBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Reset View",
      attrs: { type: "button", "data-demo-ctrl": "zoom-reset" }
    });
    resetCamBtn.addEventListener("click", () => {
      if (webglStage) {
        webglStage.resetCamera();
      } else {
        canvasZoom = 1.0;
        yaw = spec.defaultAngle === "front" ? 0.16 : spec.defaultAngle === "side" ? -1.42 : -0.78;
        renderCanvas2DAtPhase(isPlaying ? animClock : activeStepIndex / spec.frames.length);
      }
    });

    controlsBar.append(
      createElement("div", {
        className: "btn-group",
        children: [playPauseBtn, replayBtn, resetBtn]
      }),
      createElement("div", {
        className: "btn-group",
        children: [...angleButtons, zoomInBtn, zoomOutBtn, resetCamBtn]
      })
    );

    clearElement(stageNavBar);
    const prevBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "← Previous Stage",
      attrs: { type: "button", "data-demo-ctrl": "prev" }
    });
    prevBtn.addEventListener("click", prevStep);

    const nextBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Next Stage →",
      attrs: { type: "button", "data-demo-ctrl": "next" }
    });
    nextBtn.addEventListener("click", nextStep);

    stageNavBar.append(
      prevBtn,
      createElement("span", {
        className: "card-meta",
        text: reducedMotion
          ? "Reduced-motion active: gentle step transitions"
          : "Step through 5 stages or press Play 3D Motion"
      }),
      nextBtn
    );

    clearElement(stepsBar);
    spec.frames.forEach((frame, idx) => {
      const stepBtn = createElement("button", {
        className: "ex-demo__step-btn",
        text: `Stage ${frame.stepNumber}`,
        attrs: { type: "button", "aria-pressed": String(idx === activeStepIndex) }
      });
      stepBtn.addEventListener("click", () => goToStage(idx));
      stepsBar.append(stepBtn);
    });

    clearElement(phasesStrip);
    if (variant === "full") {
      spec.frames.forEach((frame, idx) => {
        const pCard = createElement("div", {
          className:
            idx === activeStepIndex
              ? "ex-demo__phase-card ex-demo__phase-card--active"
              : "ex-demo__phase-card",
          children: [
            createElement("strong", { text: `Stage ${frame.stepNumber} · ${frame.label}` }),
            createElement("p", { className: "metric-sub", text: frame.instructionText })
          ]
        });
        phasesStrip.append(pCard);
      });
    }

    renderStage();
    syncStepSelectionUi();
  }

  if (typeof IntersectionObserver !== "undefined") {
    visibilityObserver = new IntersectionObserver((entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
      if (!isVisible) {
        stopLoop();
        if (webglStage) webglStage.pause();
      } else if (isPlaying) {
        startLoopOrSync();
      }
    });
    visibilityObserver.observe(container);
  }

  const demoHeaderTitle = createElement("strong", {
    text: `${spec.characterLabel || "3D Humanoid"} Demonstration`
  });

  async function updateCharacter(nextCharacter = null) {
    if (disposed) return;
    spec = getExerciseDemonstrationSpec(exercise, { character: nextCharacter });
    container.setAttribute("data-character", spec.character);
    container.setAttribute(
      "aria-label",
      `${spec.exerciseName} ${spec.characterLabel || "3D"} visual demonstration`
    );
    demoHeaderTitle.textContent = `${spec.characterLabel || "3D Humanoid"} Demonstration`;
    if (canvas) {
      canvas.setAttribute("data-character", spec.character);
    }

    if (webglStage) {
      await webglStage.updateCharacter(spec.character);
      if (badgeEl) {
        badgeEl.textContent = `${spec.characterBadge || "3D Humanoid"} · Drag to orbit · Scroll to zoom`;
      }
      syncStepSelectionUi();
      return;
    }

    renderAllUi();
  }

  let charListener = null;
  if (!character && typeof window !== "undefined" && typeof window.addEventListener === "function") {
    charListener = (evt) => {
      updateCharacter(evt?.detail?.character || null);
    };
    window.addEventListener("avero:character-changed", charListener);
  }

  container.append(
    createElement("div", {
      className: "ex-demo__header",
      children: [demoHeaderTitle, statusPill]
    }),
    stage,
    controlsBar,
    stageNavBar,
    stepsBar,
    phaseNote,
    ...(variant === "full" ? [phasesStrip] : [])
  );

  renderAllUi();

  return {
    element: container,
    get spec() {
      return spec;
    },
    play,
    pause,
    replay,
    resetToStart,
    prevStep,
    nextStep,
    goToStage,
    updateCharacter,
    getEngineMode: () => (webglStage ? "webgl" : "canvas2d"),
    getMemoryStats: () => (webglStage ? webglStage.getMemoryStats() : null),
    isPlaying: () => isPlaying,
    isDisposed: () => disposed,
    destroy: () => {
      disposed = true;
      stageRenderToken += 1;
      isPlaying = false;
      stopLoop();
      if (webglStage) {
        webglStage.dispose();
        webglStage = null;
      }
      if (visibilityObserver) {
        visibilityObserver.disconnect();
        visibilityObserver = null;
      }
      if (charListener && typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("avero:character-changed", charListener);
        charListener = null;
      }
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      ctx = null;
      canvas = null;
    }
  };
}
