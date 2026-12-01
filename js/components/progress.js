/**
 * AVERO — Progress Indicators & Simple Charts
 * By RaynTech
 */

import { createElement } from "../utils/dom.js";
import { formatNumber } from "../utils/helpers.js";

/**
 * Create an accessible SVG circular progress ring.
 * @param {Object} options
 * @param {number} options.value
 * @param {number} options.max
 * @param {string} [options.label="of target"]
 * @returns {HTMLElement}
 */
export function createProgressRing({ value, max, label = "of target" }) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.max(0, Math.min(value, safeMax));
  const percent = Math.round((clamped / safeMax) * 100);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / safeMax) * circumference;

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 132 132");
  svg.setAttribute("aria-hidden", "true");

  const track = document.createElementNS(svgNS, "circle");
  track.setAttribute("class", "progress-ring__track");
  track.setAttribute("cx", "66");
  track.setAttribute("cy", "66");
  track.setAttribute("r", String(radius));

  const fill = document.createElementNS(svgNS, "circle");
  fill.setAttribute("class", "progress-ring__fill");
  fill.setAttribute("cx", "66");
  fill.setAttribute("cy", "66");
  fill.setAttribute("r", String(radius));
  fill.setAttribute("stroke-dasharray", String(circumference));
  fill.setAttribute("stroke-dashoffset", String(offset));

  svg.append(track, fill);

  const center = createElement("div", {
    className: "progress-ring__center",
    children: [
      createElement("span", { className: "progress-ring__value", text: `${percent}%` }),
      createElement("span", { className: "progress-ring__label", text: label })
    ]
  });

  return createElement("div", {
    className: "progress-ring",
    attrs: {
      role: "progressbar",
      "aria-valuenow": String(Math.round(value)),
      "aria-valuemin": "0",
      "aria-valuemax": String(safeMax),
      "aria-label": `${formatNumber(value)} ${label} (${percent}%)`
    },
    children: [svg, center]
  });
}

/**
 * Create a linear progress bar.
 * @param {Object} options
 * @param {number} options.value
 * @param {number} options.max
 * @param {string} [options.ariaLabel="Progress"]
 * @returns {HTMLElement}
 */
export function createProgressBar({ value, max, ariaLabel = "Progress" }) {
  const safeMax = max > 0 ? max : 1;
  const percent = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  const fill = createElement("div", { className: "progress-bar__fill" });
  fill.style.width = `${percent}%`;

  return createElement("div", {
    className: "progress-bar",
    attrs: {
      role: "progressbar",
      "aria-valuenow": String(percent),
      "aria-valuemin": "0",
      "aria-valuemax": "100",
      "aria-label": ariaLabel
    },
    children: [fill]
  });
}

/**
 * Create a simple bar chart (supports 7-day weekly or 5-bucket monthly views).
 * @param {Object} options
 * @param {Array<{ day: string, steps: number, workoutDone?: boolean }>} options.items
 * @param {number} options.maxValue
 * @param {"steps"|"sessions"} [options.unit="steps"]
 * @returns {HTMLElement}
 */
export function createWeeklyBarChart({ items, maxValue, unit = "steps" }) {
  const safeMax = maxValue > 0 ? maxValue : 1;

  const formatBarValue = (val) => {
    if (unit === "sessions") return String(Math.round(val));
    if (val === 0) return "0";
    if (val < 1000) return formatNumber(val);
    return `${(val / 1000).toFixed(1)}k`;
  };

  const bars = items.map((item) => {
    const heightPercent =
      item.steps <= 0
        ? 0
        : Math.max(8, Math.min(100, Math.round((item.steps / safeMax) * 100)));
    const fill = createElement("div", {
      className: item.workoutDone === false ? "bar-chart__fill bar-chart__fill--muted" : "bar-chart__fill"
    });
    fill.style.height = `${heightPercent}%`;

    const unitLabel = unit === "sessions" ? "session(s)" : "steps";
    const track = createElement("div", {
      className: "bar-chart__track",
      attrs: { title: `${item.day}: ${formatNumber(item.steps)} ${unitLabel}` },
      children: [fill]
    });

    return createElement("div", {
      className: "bar-chart__item",
      children: [
        createElement("span", {
          className: "bar-chart__value",
          text: formatBarValue(item.steps)
        }),
        track,
        createElement("span", { className: "bar-chart__label", text: item.day })
      ]
    });
  });

  const chart = createElement("div", {
    className: "bar-chart",
    attrs: { role: "img", "aria-label": `${unit === "sessions" ? "Workout" : "Walking"} activity bar chart` },
    children: bars
  });
  chart.style.gridTemplateColumns = `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))`;
  return chart;
}

