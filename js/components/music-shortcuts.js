/**
 * AVERO — Workout Music Shortcuts Component
 * By RaynTech
 *
 * Allows users to save, categorize, edit, remove, and launch external music
 * playlists or keyless YouTube embeds from the workout screen with offline notice.
 */

import { connectivityService } from "../pwa/connectivity.service.js";
import {
  deleteMusicShortcut,
  getMusicShortcuts,
  MUSIC_CATEGORIES,
  saveMusicShortcut
} from "../services/music.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { createFormField, setFieldError } from "./forms.js";
import { createErrorBanner } from "./statusBanner.js";
import { showToast } from "./toast.js";

/**
 * Create a reusable Workout Music Shortcuts card.
 * @returns {HTMLElement}
 */
export function createMusicShortcutsCard() {
  const card = createElement("article", {
    className: "card",
    attrs: { "aria-label": "Workout music shortcuts" }
  });

  let activeCategory = "All";
  let editingId = null;
  let embeddedId = null;
  let showForm = false;

  function render() {
    clearElement(card);
    const isOnline = connectivityService.getState().isOnline;
    const allShortcuts = getMusicShortcuts();
    const editingItem = editingId
      ? allShortcuts.find((s) => s.id === editingId) || null
      : null;

    const visibleShortcuts =
      activeCategory === "All"
        ? allShortcuts
        : allShortcuts.filter((s) => s.category === activeCategory);

    const addToggleBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: showForm ? "Hide Form" : "+ Add Playlist / Link",
      attrs: { type: "button" }
    });
    addToggleBtn.addEventListener("click", () => {
      showForm = !showForm;
      if (!showForm) editingId = null;
      render();
    });

    const header = createElement("div", {
      className: "card-header",
      children: [
        createElement("div", {
          children: [
            createElement("h3", { className: "card-title", text: "Workout Music Shortcuts" }),
            createElement("p", {
              className: "card-meta",
              text: "Save quick links to your playlists (Spotify, YouTube Music, Apple Music, or YouTube)."
            })
          ]
        }),
        addToggleBtn
      ]
    });

    const nodes = [header];

    if (!isOnline) {
      nodes.push(
        createErrorBanner({
          title: "Offline — Streaming Links Unavailable",
          message:
            "Music apps, playlist links, and embedded YouTube players require an active internet connection."
        })
      );
    }

    // Category filter tabs
    const filterTabs = createElement("div", {
      className: "tab-group",
      attrs: { role: "group", "aria-label": "Filter music shortcuts by category" }
    });
    for (const cat of ["All", ...MUSIC_CATEGORIES]) {
      const btn = createElement("button", {
        className: "tab-btn",
        text: cat,
        attrs: { type: "button", "aria-pressed": String(activeCategory === cat) }
      });
      btn.addEventListener("click", () => {
        activeCategory = cat;
        render();
      });
      filterTabs.append(btn);
    }
    nodes.push(filterTabs);

    // Add / Edit form
    if (showForm || editingItem) {
      const titleField = createFormField({
        id: "music-shortcut-title",
        label: "Playlist / Link Title",
        placeholder: "e.g., Morning Energy Mix",
        value: editingItem?.title || "",
        required: true
      });
      const urlField = createFormField({
        id: "music-shortcut-url",
        label: "Playlist or Music App URL",
        type: "url",
        placeholder: "https://open.spotify.com/playlist/... or https://youtube.com/...",
        value: editingItem?.url || "",
        required: true
      });

      const catSelect = createElement("select", {
        className: "form-control",
        attrs: { id: "music-shortcut-category" }
      });
      for (const cat of MUSIC_CATEGORIES) {
        const opt = createElement("option", { text: cat, attrs: { value: cat } });
        if ((editingItem?.category || "Upbeat") === cat) opt.selected = true;
        catSelect.append(opt);
      }

      const saveBtn = createElement("button", {
        className: "btn btn--primary btn--sm",
        text: editingItem ? "Update Shortcut" : "Save Shortcut",
        attrs: { type: "submit" }
      });
      const cancelBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Cancel",
        attrs: { type: "button" }
      });
      cancelBtn.addEventListener("click", () => {
        editingId = null;
        showForm = false;
        render();
      });

      const form = createElement("form", {
        className: "calendar-edit-panel",
        attrs: { novalidate: "true" },
        children: [
          titleField.wrapper,
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "music-shortcut-category" },
                text: "Category / Mood"
              }),
              catSelect
            ]
          }),
          urlField.wrapper,
          createElement("div", {
            className: "btn-group",
            children: [saveBtn, cancelBtn]
          })
        ]
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        setFieldError(titleField.wrapper, titleField.errorEl, "");
        setFieldError(urlField.wrapper, urlField.errorEl, "");

        const res = await saveMusicShortcut({
          id: editingItem?.id,
          title: titleField.input.value,
          category: catSelect.value,
          url: urlField.input.value
        });
        if (!res.ok) {
          if (/title/i.test(res.error || "")) {
            setFieldError(titleField.wrapper, titleField.errorEl, res.error);
          } else {
            setFieldError(urlField.wrapper, urlField.errorEl, res.error);
          }
          return;
        }
        editingId = null;
        showForm = false;
        showToast(editingItem ? "Updated music shortcut." : "Saved music shortcut.");
        render();
      });

      nodes.push(form);
    }

    // List of saved shortcuts
    if (visibleShortcuts.length === 0) {
      nodes.push(
        createElement("p", {
          className: "card-meta",
          text:
            allShortcuts.length === 0
              ? "No music shortcuts saved yet. Add a Spotify, Apple Music, or YouTube link for quick playback access."
              : `No music shortcuts in "${activeCategory}" yet.`
        })
      );
    } else {
      const listStack = createElement("div", { className: "form-stack" });

      for (const item of visibleShortcuts) {
        const actions = [];
        if (isOnline) {
          actions.push(
            createElement("a", {
              className: "btn btn--primary btn--sm",
              text: `Open ${item.provider || "Link"}`,
              attrs: {
                href: item.url,
                target: "_blank",
                rel: "noopener noreferrer"
              }
            })
          );
        }

        if (isOnline && item.youtubeEmbedUrl) {
          const isEmbedOpen = embeddedId === item.id;
          const embedBtn = createElement("button", {
            className: "btn btn--secondary btn--sm",
            text: isEmbedOpen ? "Hide Player" : "Embed Player",
            attrs: { type: "button" }
          });
          embedBtn.addEventListener("click", () => {
            embeddedId = isEmbedOpen ? null : item.id;
            render();
          });
          actions.push(embedBtn);
        }

        const editBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Edit",
          attrs: { type: "button" }
        });
        editBtn.addEventListener("click", () => {
          editingId = item.id;
          showForm = true;
          render();
        });

        const delBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Remove",
          attrs: { type: "button" }
        });
        delBtn.addEventListener("click", async () => {
          await deleteMusicShortcut(item.id);
          if (embeddedId === item.id) embeddedId = null;
          showToast(`Removed "${item.title}".`);
          render();
        });

        actions.push(editBtn, delBtn);

        const itemChildren = [
          createElement("div", {
            className: "card-header",
            children: [
              createElement("div", {
                children: [
                  createElement("strong", { text: item.title }),
                  createElement("p", {
                    className: "card-meta",
                    text: `${item.category} · ${item.provider || "Music Link"}`
                  })
                ]
              }),
              createElement("span", { className: "badge badge--muted", text: item.category })
            ]
          }),
          createElement("div", { className: "btn-group", children: actions })
        ];

        if (isOnline && embeddedId === item.id && item.youtubeEmbedUrl) {
          const iframe = createElement("iframe", {
            className: "video-iframe",
            attrs: {
              src: item.youtubeEmbedUrl,
              title: `${item.title} music player`,
              loading: "lazy",
              allow:
                "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
              allowfullscreen: "true"
            }
          });
          itemChildren.push(
            createElement("div", {
              className: "video-frame-wrap",
              children: [iframe]
            })
          );
        }

        listStack.append(
          createElement("div", {
            className: "notice-banner",
            children: itemChildren
          })
        );
      }

      nodes.push(listStack);
    }

    card.append(...nodes);
  }

  render();
  return card;
}
