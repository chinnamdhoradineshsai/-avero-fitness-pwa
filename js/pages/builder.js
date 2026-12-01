/**
 * AVERO — Custom Workout Builder Page (#builder)
 * By RaynTech
 */

import { createEmptyState } from "../components/emptyState.js";
import { openExerciseGuideModal } from "../components/exercise-guide-modal.js";
import { createFormField, setFieldError } from "../components/forms.js";
import { showToast } from "../components/toast.js";
import {
  filterLibraryExercises,
  getAllLibraryExercises,
  LIBRARY_CATEGORIES
} from "../services/library.service.js";
import {
  DURATION_OPTIONS,
  formatDurationLabel,
  getUserProfile
} from "../services/profile.service.js";
import { getTrainingEnvironment, isExerciseAllowed } from "../services/workout.service.js";
import {
  deleteCustomRoutine,
  duplicateCustomRoutine,
  getCustomRoutines,
  reorderRoutineExercise,
  saveCustomRoutine,
  startCustomRoutineSession,
  validateRoutineEquipmentCompatibility
} from "../services/routine.service.js";
import { formatIsoDate } from "../utils/date.js";
import { clearElement, createElement } from "../utils/dom.js";

/**
 * Render the Stage 10 Custom Workout Builder page.
 * @returns {HTMLElement}
 */
export function renderBuilderPage() {
  const root = createElement("div", { className: "form-stack" });
  const profile = getUserProfile();
  const library = getAllLibraryExercises();

  let editingId = null;
  let draftName = "";
  let draftDuration = profile.preferredDuration || 30;
  let draftExercises = [];
  let pickerSearch = "";
  let pickerCategory = "All";
  let pickerOnlyMine = true;

  const savedContainer = createElement("section", {
    className: "form-stack",
    attrs: { "aria-label": "Saved custom workouts" }
  });
  const editorContainer = createElement("section", {
    className: "card",
    attrs: { "aria-label": "Custom workout editor" }
  });

  function resetDraft() {
    editingId = null;
    draftName = "";
    draftDuration = profile.preferredDuration || 30;
    draftExercises = [];
  }

  function renderSavedList() {
    clearElement(savedContainer);
    const routines = getCustomRoutines();

    if (routines.length === 0) {
      savedContainer.append(
        createEmptyState({
          title: "No Custom Routines Yet",
          description:
            "Build your own custom workout below by combining your favourite equipment-safe exercises, sets, reps, and rest times.",
          actionLabel: "Focus Editor Below",
          onAction: () => {
            document.getElementById("builder-routine-name")?.focus();
          }
        })
      );
      return;
    }

    const grid = createElement("div", { className: "card-grid card-grid--two" });

    for (const routine of routines) {
      const compat = validateRoutineEquipmentCompatibility(routine.exercises, profile);

      const startBtn = createElement("button", {
        className: "btn btn--primary btn--sm",
        text: "Start Workout",
        attrs: { type: "button" }
      });
      startBtn.addEventListener("click", () => {
        if (!compat.compatible) {
          showToast(
            `Equipment mismatch on: ${compat.incompatibleExercises.map((e) => e.name).join(", ")}. Edit routine or update equipment first.`,
            "error"
          );
          return;
        }
        const session = startCustomRoutineSession(routine, profile);
        if (session) {
          window.location.hash = "#session";
        }
      });

      const editBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Edit",
        attrs: { type: "button" }
      });
      editBtn.addEventListener("click", () => {
        editingId = routine.id;
        draftName = routine.name;
        draftDuration = routine.targetDuration || 30;
        draftExercises = routine.exercises.map((item) => ({ ...item }));
        renderEditor();
        document.getElementById("builder-routine-name")?.focus();
      });

      const dupBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Duplicate",
        attrs: { type: "button" }
      });
      dupBtn.addEventListener("click", async () => {
        const res = await duplicateCustomRoutine(routine.id);
        if (res.ok) {
          showToast(`Duplicated "${routine.name}".`);
          renderSavedList();
        }
      });

      const delBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Delete",
        attrs: { type: "button" }
      });
      delBtn.addEventListener("click", async () => {
        await deleteCustomRoutine(routine.id);
        if (editingId === routine.id) {
          resetDraft();
          renderEditor();
        }
        showToast(`Deleted "${routine.name}".`);
        renderSavedList();
      });

      grid.append(
        createElement("article", {
          className: "card",
          children: [
            createElement("div", {
              className: "card-header",
              children: [
                createElement("div", {
                  children: [
                    createElement("h3", { className: "card-title", text: routine.name }),
                    createElement("p", {
                      className: "card-meta",
                      text: `${routine.exercises.length} exercise${routine.exercises.length === 1 ? "" : "s"} · ${routine.targetDuration} min · Updated ${formatIsoDate((routine.updatedAt || "").slice(0, 10))}`
                    })
                  ]
                }),
                createElement("span", {
                  className: compat.compatible ? "badge" : "badge badge--muted",
                  text: compat.compatible ? "Ready" : "Equipment Check"
                })
              ]
            }),
            createElement("ul", {
              className: "info-list",
              children: routine.exercises.slice(0, 5).map((ex) =>
                createElement("li", {
                  className: "info-list-item",
                  children: [
                    createElement("span", { className: "info-label", text: ex.name }),
                    createElement("span", {
                      className: "info-value",
                      text: `${ex.sets} × ${ex.reps} (${ex.restSeconds}s)`
                    })
                  ]
                })
              )
            }),
            ...(!compat.compatible
              ? [
                  createElement("p", {
                    className: "card-meta",
                    text: `Requires extra equipment for: ${compat.incompatibleExercises.map((i) => i.name).join(", ")}.`
                  })
                ]
              : []),
            createElement("div", {
              className: "btn-group",
              children: [startBtn, editBtn, dupBtn, delBtn]
            })
          ]
        })
      );
    }

    savedContainer.append(grid);
  }

  function renderEditor() {
    clearElement(editorContainer);

    const nameField = createFormField({
      id: "builder-routine-name",
      label: editingId ? "Edit Routine Name" : "New Routine Name",
      placeholder: "e.g., Morning Upper & Core",
      value: draftName,
      required: true
    });
    nameField.input.addEventListener("input", () => {
      draftName = nameField.input.value;
    });

    const durationSelect = createElement("select", {
      className: "form-control",
      attrs: { id: "builder-duration-select" }
    });
    for (const mins of DURATION_OPTIONS) {
      const opt = createElement("option", {
        text: formatDurationLabel(mins),
        attrs: { value: String(mins) }
      });
      if (Number(draftDuration) === mins) opt.selected = true;
      durationSelect.append(opt);
    }
    durationSelect.addEventListener("change", () => {
      draftDuration = Number(durationSelect.value) || 30;
    });

    const compat = validateRoutineEquipmentCompatibility(draftExercises, profile);

    const selectedNodes = [];
    if (draftExercises.length === 0) {
      selectedNodes.push(
        createElement("p", {
          className: "card-meta",
          text: "No exercises added yet. Select exercises from the picker below."
        })
      );
    } else {
      draftExercises.forEach((item, idx) => {
        const setsInput = createElement("input", {
          className: "form-control",
          attrs: { type: "number", min: "1", max: "10", value: String(item.sets), "aria-label": `${item.name} sets` }
        });
        setsInput.addEventListener("change", () => {
          item.sets = Math.max(1, Math.min(10, Number(setsInput.value) || 3));
        });

        const repsInput = createElement("input", {
          className: "form-control",
          attrs: { type: "text", value: item.reps, maxlength: "24", "aria-label": `${item.name} reps` }
        });
        repsInput.addEventListener("change", () => {
          item.reps = repsInput.value.trim() || "8–12";
        });

        const restInput = createElement("input", {
          className: "form-control",
          attrs: { type: "number", min: "15", max: "300", step: "5", value: String(item.restSeconds), "aria-label": `${item.name} rest seconds` }
        });
        restInput.addEventListener("change", () => {
          item.restSeconds = Math.max(15, Math.min(300, Number(restInput.value) || 60));
        });

        const upBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Up",
          attrs: { type: "button", ...(idx === 0 ? { disabled: "true" } : {}) }
        });
        upBtn.addEventListener("click", () => {
          draftExercises = reorderRoutineExercise(draftExercises, idx, -1);
          renderEditor();
        });

        const downBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Down",
          attrs: { type: "button", ...(idx === draftExercises.length - 1 ? { disabled: "true" } : {}) }
        });
        downBtn.addEventListener("click", () => {
          draftExercises = reorderRoutineExercise(draftExercises, idx, 1);
          renderEditor();
        });

        const remBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Remove",
          attrs: { type: "button" }
        });
        remBtn.addEventListener("click", () => {
          draftExercises.splice(idx, 1);
          renderEditor();
        });

        selectedNodes.push(
          createElement("div", {
            className: "notice-banner",
            children: [
              createElement("div", {
                className: "card-header",
                children: [
                  createElement("strong", { text: `${idx + 1}. ${item.name}` }),
                  createElement("div", { className: "btn-group", children: [upBtn, downBtn, remBtn] })
                ]
              }),
              createElement("div", {
                className: "library-filters",
                children: [
                  createElement("div", {
                    className: "form-group",
                    children: [createElement("span", { className: "form-label", text: "Sets" }), setsInput]
                  }),
                  createElement("div", {
                    className: "form-group",
                    children: [createElement("span", { className: "form-label", text: "Reps / Duration" }), repsInput]
                  }),
                  createElement("div", {
                    className: "form-group",
                    children: [createElement("span", { className: "form-label", text: "Rest (sec)" }), restInput]
                  })
                ]
              })
            ]
          })
        );
      });
    }

    // Exercise picker controls
    const searchEl = createElement("input", {
      className: "form-control",
      attrs: { type: "search", placeholder: "Search exercises to add...", value: pickerSearch }
    });
    const pickerListMount = createElement("div", { className: "form-stack" });

    function renderPickerResults() {
      clearElement(pickerListMount);
      const matches = filterLibraryExercises(
        library,
        {
          search: pickerSearch,
          category: pickerCategory,
          onlyMyEquipment: pickerOnlyMine
        },
        profile
      ).slice(0, 14);

      if (matches.length === 0) {
        pickerListMount.append(
          createElement("p", {
            className: "card-meta",
            text: "No exercises match that search."
          })
        );
        return;
      }

      for (const ex of matches) {
        const addBtn = createElement("button", {
          className: "btn btn--secondary btn--sm",
          text: "+ Add",
          attrs: { type: "button" }
        });
        addBtn.addEventListener("click", () => {
          const mode = getTrainingEnvironment(profile);
          const effectiveEquip = mode === "gym" ? "Full gym equipment" : profile.equipment;
          if (!isExerciseAllowed(ex, effectiveEquip, profile.ownedBasicEquipment, mode)) {
            showToast(
              `${ex.name} requires ${ex.requiredEquipment?.join(", ") || ex.equipmentTier}, which is outside your current ${mode === "gym" ? "Gym" : "Home"} equipment setting.`,
              "error"
            );
            return;
          }
          draftExercises.push({
            exerciseId: ex.id,
            name: ex.name,
            category: ex.category,
            sets: ex.sets,
            reps: ex.reps,
            restSeconds: ex.restSeconds
          });
          showToast(`Added ${ex.name} to routine.`);
          renderEditor();
        });

        const infoBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Form",
          attrs: { type: "button" }
        });
        infoBtn.addEventListener("click", () => openExerciseGuideModal(ex, profile));

        pickerListMount.append(
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", {
                className: "info-label",
                text: `${ex.name} (${ex.category} · ${ex.equipmentTier})`
              }),
              createElement("div", { className: "btn-group", children: [infoBtn, addBtn] })
            ]
          })
        );
      }
    }

    searchEl.addEventListener("input", () => {
      pickerSearch = searchEl.value;
      renderPickerResults();
    });

    const catSelect = createElement("select", {
      className: "form-control",
      attrs: { "aria-label": "Filter picker by category" }
    });
    for (const c of LIBRARY_CATEGORIES) {
      const opt = createElement("option", { text: c, attrs: { value: c } });
      if (pickerCategory === c) opt.selected = true;
      catSelect.append(opt);
    }
    catSelect.addEventListener("change", () => {
      pickerCategory = catSelect.value;
      renderPickerResults();
    });

    const onlyMineToggle = createElement("input", {
      attrs: { type: "checkbox", id: "builder-only-my-equip" }
    });
    onlyMineToggle.checked = pickerOnlyMine;
    onlyMineToggle.addEventListener("change", () => {
      pickerOnlyMine = onlyMineToggle.checked;
      renderPickerResults();
    });

    renderPickerResults();

    const saveBtn = createElement("button", {
      className: "btn btn--primary",
      text: editingId ? "Update Custom Routine" : "Save Custom Routine",
      attrs: { type: "button" }
    });
    saveBtn.addEventListener("click", async () => {
      setFieldError(nameField.wrapper, nameField.errorEl, "");
      const res = await saveCustomRoutine({
        id: editingId,
        name: nameField.input.value,
        targetDuration: Number(durationSelect.value) || 30,
        exercises: draftExercises
      });
      if (!res.ok) {
        if (/name/i.test(res.error || "")) {
          setFieldError(nameField.wrapper, nameField.errorEl, res.error);
        }
        showToast(res.error || "Unable to save routine.", "error");
        return;
      }
      showToast(editingId ? `Updated "${res.routine.name}".` : `Saved "${res.routine.name}"!`);
      resetDraft();
      renderSavedList();
      renderEditor();
    });

    const resetBtn = createElement("button", {
      className: "btn btn--ghost",
      text: editingId ? "Cancel Edit" : "Clear Draft",
      attrs: { type: "button" }
    });
    resetBtn.addEventListener("click", () => {
      resetDraft();
      renderEditor();
    });

    editorContainer.append(
      createElement("h2", {
        className: "card-title",
        text: editingId ? "Edit Custom Routine" : "Create Custom Routine"
      }),
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [
          nameField.wrapper,
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "builder-duration-select" },
                text: "Target Duration"
              }),
              durationSelect
            ]
          })
        ]
      }),
      ...(!compat.compatible
        ? [
            createElement("div", {
              className: "notice-banner",
              children: [
                createElement("span", {
                  className: "notice-title",
                  text: "Equipment Compatibility Notice"
                }),
                createElement("p", {
                  className: "notice-text",
                  text: `Some selected exercises (${compat.incompatibleExercises.map((e) => e.name).join(", ")}) require gear outside your current profile (${profile.equipment}). Remove them or update your profile before starting.`
                })
              ]
            })
          ]
        : []),
      createElement("strong", { text: `Exercise Sequence (${draftExercises.length})` }),
      ...selectedNodes,
      createElement("div", { className: "btn-group", children: [saveBtn, resetBtn] }),
      createElement("div", {
        className: "calendar-edit-panel",
        children: [
          createElement("strong", { text: "Add Exercises From Library" }),
          createElement("div", {
            className: "library-filters",
            children: [searchEl, catSelect]
          }),
          createElement("label", {
            className: "toggle-card",
            attrs: { for: "builder-only-my-equip" },
            children: [
              createElement("span", {
                className: "form-label",
                text: `Only my equipment (${profile.equipment})`
              }),
              onlyMineToggle
            ]
          }),
          pickerListMount
        ]
      })
    );
  }

  renderSavedList();
  renderEditor();

  root.append(
    createElement("section", {
      className: "page-header",
      children: [
        createElement("span", { className: "page-eyebrow", text: "Custom Programming" }),
        createElement("h1", { text: "Custom Workout Builder" }),
        createElement("p", {
          className: "page-subtitle",
          text: "Create, reorder, duplicate, and launch personalized routines using your equipment-safe exercise library."
        })
      ]
    }),
    createElement("div", {
      className: "btn-group",
      children: [
        createElement("a", {
          className: "btn btn--ghost btn--sm",
          text: "Back to Workouts",
          attrs: { href: "#workouts" }
        })
      ]
    }),
    savedContainer,
    editorContainer
  );

  return root;
}
