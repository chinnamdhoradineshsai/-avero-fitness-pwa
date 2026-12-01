/**
 * AVERO — Local SVG Food & Hydration Illustrations
 * By RaynTech
 *
 * Crisp offline-first vector illustrations for AVERO Nutrition categories.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

const FOOD_SHAPES = {
  grain_bowl: [
    { tag: "path", attrs: { d: "M35 42 C35 64, 125 64, 125 42 Z", fill: "rgba(16, 185, 129, 0.22)", stroke: "#10b981", "stroke-width": 2.5 } },
    { tag: "circle", attrs: { cx: 65, cy: 36, r: 8, fill: "#34d399" } },
    { tag: "circle", attrs: { cx: 88, cy: 33, r: 9, fill: "#fbbf24" } },
    { tag: "circle", attrs: { cx: 105, cy: 38, r: 7, fill: "#60a5fa" } }
  ],
  lentil_plate: [
    { tag: "circle", attrs: { cx: 80, cy: 40, r: 28, fill: "rgba(148, 163, 184, 0.14)", stroke: "#94a3b8", "stroke-width": 2 } },
    { tag: "circle", attrs: { cx: 70, cy: 36, r: 10, fill: "#f59e0b" } },
    { tag: "circle", attrs: { cx: 92, cy: 44, r: 9, fill: "#10b981" } },
    { tag: "circle", attrs: { cx: 88, cy: 28, r: 6, fill: "#cbd5e1" } }
  ],
  fruit_nuts: [
    { tag: "circle", attrs: { cx: 64, cy: 42, r: 14, fill: "#ef4444", opacity: "0.85" } },
    { tag: "ellipse", attrs: { cx: 95, cy: 45, rx: 14, ry: 9, fill: "#fbbf24" } },
    { tag: "circle", attrs: { cx: 106, cy: 30, r: 5, fill: "#a16207" } },
    { tag: "path", attrs: { d: "M64 28 Q68 20 75 23", stroke: "#10b981", "stroke-width": 2.5, fill: "none" } }
  ],
  protein_plate: [
    { tag: "ellipse", attrs: { cx: 72, cy: 42, rx: 22, ry: 14, fill: "rgba(56, 189, 248, 0.25)", stroke: "#38bdf8", "stroke-width": 2.2 } },
    { tag: "circle", attrs: { cx: 104, cy: 36, r: 10, fill: "#10b981" } },
    { tag: "circle", attrs: { cx: 106, cy: 52, r: 7, fill: "#f59e0b" } }
  ],
  hydration_glass: [
    { tag: "polygon", attrs: { points: "60,18 100,18 93,64 67,64", fill: "rgba(56, 189, 248, 0.18)", stroke: "#38bdf8", "stroke-width": 2.5 } },
    { tag: "polygon", attrs: { points: "64,34 96,34 92,62 68,62", fill: "rgba(56, 189, 248, 0.48)" } }
  ]
};

/**
 * Create a clean local SVG visual for a food card or hydration view.
 */
export function createFoodIllustration(key = "grain_bowl", label = "Balanced food illustration") {
  const shapeList = FOOD_SHAPES[key] || FOOD_SHAPES.grain_bowl;
  const svg = el("svg", {
    viewBox: "0 0 160 80",
    class: "exercise-illustration-svg",
    role: "img",
    "aria-label": label
  });
  svg.append(
    el("rect", {
      x: 2,
      y: 2,
      width: 156,
      height: 76,
      rx: 10,
      fill: "rgba(15, 23, 42, 0.45)",
      stroke: "rgba(148, 163, 184, 0.22)"
    })
  );
  for (const s of shapeList) {
    svg.append(el(s.tag, s.attrs));
  }
  return svg;
}
