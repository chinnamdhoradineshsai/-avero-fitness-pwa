/**
 * AVERO — Reusable Interactive Rounded SVG Checkbox Component
 * By RaynTech
 */

import { createElement } from "../utils/dom.js";

/**
 * Create an accessible, keyboard-friendly animated rounded checkbox.
 * Maintains a minimum 44x44px hit target and optional minimal visual style.
 * @param {Object} options
 */
export function createCustomCheckbox({
  id,
  label = "",
  checked = false,
  disabled = false,
  variant = null,
  className = "",
  onChange = null
} = {}) {
  const input = createElement("input", {
    className: "avero-checkbox__input",
    attrs: {
      type: "checkbox",
      ...(id ? { id } : {}),
      ...(disabled ? { disabled: "disabled" } : {})
    }
  });
  input.checked = Boolean(checked);

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "avero-checkbox__check");

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", "M4.5 10.5l3.5 3.5 7.5-8");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "2.4");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);

  const box = createElement("span", {
    className: "avero-checkbox__box",
    attrs: { "aria-hidden": "true" }
  });
  box.append(svg);

  const classes = ["avero-checkbox"];
  if (variant === "minimal") classes.push("avero-checkbox--minimal");
  if (disabled) classes.push("avero-checkbox--disabled");
  if (className) classes.push(className);

  const children = [input, box];
  if (label) {
    children.push(
      createElement("span", {
        className: "avero-checkbox__label",
        text: label
      })
    );
  }

  const wrapper = createElement("label", {
    className: classes.join(" "),
    attrs: id ? { for: id } : {},
    children
  });

  if (typeof onChange === "function") {
    input.addEventListener("change", () => {
      onChange(input.checked, input);
    });
  }

  return {
    element: wrapper,
    input,
    isChecked: () => input.checked,
    setChecked: (nextVal) => {
      input.checked = Boolean(nextVal);
    }
  };
}
