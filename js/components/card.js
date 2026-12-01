/**
 * AVERO — Reusable Card & Heading Components
 * By RaynTech
 */

import { createElement } from "../utils/dom.js";

export function createSectionHeading(title, accessory = null) {
  const children = [
    createElement("h2", { className: "section-heading__title", text: title })
  ];
  if (accessory) {
    children.push(accessory);
  }
  return createElement("div", {
    className: "section-heading",
    children
  });
}

export function createMetricCard({
  title,
  value,
  subtitle,
  badgeText,
  badgeVariant = "muted",
  extra = []
}) {
  const headerChildren = [
    createElement("h3", { className: "card-title", text: title })
  ];

  if (badgeText) {
    const badgeClass =
      badgeVariant === "sample"
        ? "badge badge--sample"
        : badgeVariant === "accent"
          ? "badge"
          : "badge badge--muted";
    headerChildren.push(createElement("span", { className: badgeClass, text: badgeText }));
  }

  return createElement("article", {
    className: "card",
    children: [
      createElement("div", { className: "card-header", children: headerChildren }),
      createElement("p", { className: "metric-value", text: value }),
      createElement("p", { className: "metric-sub", text: subtitle }),
      ...extra
    ]
  });
}

/**
 * Create an interactive workout day card showing day, category, duration,
 * exercise count, and completion status.
 * @param {Object} workout
 * @param {(workout: Object) => void} onSelect
 * @returns {HTMLButtonElement}
 */
export function createWorkoutCard(workout, onSelect) {
  const statusText = workout.completionStatus || (workout.isRest ? "Rest Day" : "Scheduled");
  const statusBadgeClass =
    statusText === "Completed" ? "badge" : "badge badge--muted";

  const badges = [
    ...workout.muscleGroups.map((group) =>
      createElement("span", { className: "badge badge--muted", text: group })
    )
  ];

  if (!workout.isRest && workout.plannedDuration) {
    badges.push(
      createElement("span", {
        className: "badge badge--muted",
        text: `${workout.plannedDuration} min`
      })
    );
  }

  if (!workout.isRest) {
    badges.push(
      createElement("span", {
        className: "badge badge--muted",
        text: `${workout.exerciseCount} exercises`
      })
    );
  }

  const card = createElement("button", {
    className: workout.isRest
      ? "card card--interactive card--rest"
      : "card card--interactive",
    attrs: {
      type: "button",
      "aria-label": `${workout.day}: ${workout.focus} (${statusText})`
    },
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("div", {
            children: [
              createElement("span", { className: "card-meta", text: workout.day }),
              createElement("h3", { className: "card-title", text: workout.focus })
            ]
          }),
          createElement("span", {
            className: statusBadgeClass,
            text: statusText
          })
        ]
      }),
      createElement("p", { className: "metric-sub", text: workout.summary }),
      createElement("div", { className: "badge-row", children: badges })
    ]
  });

  card.addEventListener("click", () => onSelect(workout));
  return card;
}
