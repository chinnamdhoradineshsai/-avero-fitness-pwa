/**
 * AVERO — Original SVG Exercise Illustrations
 * By RaynTech
 *
 * Generates clean, high-contrast, offline-ready vector movement illustrations
 * without external image requests or third-party dependencies.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs)) {
    node.setAttribute(key, String(val));
  }
  return node;
}

const POSE_SHAPES = {
  push: [
    { tag: "line", attrs: { x1: 18, y1: 68, x2: 142, y2: 68, stroke: "#334155", "stroke-width": 2.5, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 35, y1: 66, x2: 105, y2: 36, stroke: "#10b981", "stroke-width": 4, "stroke-linecap": "round" } },
    { tag: "circle", attrs: { cx: 114, cy: 31, r: 7, fill: "#10b981" } },
    { tag: "line", attrs: { x1: 98, y1: 40, x2: 102, y2: 66, stroke: "#60a5fa", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "path", attrs: { d: "M126 42 L126 56 M121 51 L126 57 L131 51", stroke: "#94a3b8", "stroke-width": 2, fill: "none", "stroke-linecap": "round" } }
  ],
  pull: [
    { tag: "line", attrs: { x1: 20, y1: 68, x2: 140, y2: 68, stroke: "#334155", "stroke-width": 2.5, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 58, y1: 67, x2: 62, y2: 43, stroke: "#94a3b8", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 62, y1: 43, x2: 96, y2: 28, stroke: "#10b981", "stroke-width": 4, "stroke-linecap": "round" } },
    { tag: "circle", attrs: { cx: 104, cy: 22, r: 7, fill: "#10b981" } },
    { tag: "line", attrs: { x1: 88, y1: 32, x2: 72, y2: 50, stroke: "#60a5fa", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "path", attrs: { d: "M78 46 L94 38", stroke: "#38bdf8", "stroke-width": 2, "stroke-dasharray": "3 2" } }
  ],
  squat: [
    { tag: "line", attrs: { x1: 20, y1: 70, x2: 140, y2: 70, stroke: "#334155", "stroke-width": 2.5, "stroke-linecap": "round" } },
    { tag: "circle", attrs: { cx: 80, cy: 17, r: 7, fill: "#10b981" } },
    { tag: "line", attrs: { x1: 76, y1: 25, x2: 64, y2: 45, stroke: "#10b981", "stroke-width": 4, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 64, y1: 45, x2: 88, y2: 49, stroke: "#60a5fa", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 88, y1: 49, x2: 84, y2: 68, stroke: "#94a3b8", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "path", attrs: { d: "M108 32 L108 54 M103 49 L108 55 L113 49", stroke: "#94a3b8", "stroke-width": 2, fill: "none", "stroke-linecap": "round" } }
  ],
  hinge: [
    { tag: "line", attrs: { x1: 20, y1: 68, x2: 140, y2: 68, stroke: "#334155", "stroke-width": 2.5, "stroke-linecap": "round" } },
    { tag: "circle", attrs: { cx: 42, cy: 61, r: 6.5, fill: "#10b981" } },
    { tag: "line", attrs: { x1: 50, y1: 63, x2: 88, y2: 42, stroke: "#10b981", "stroke-width": 4, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 88, y1: 42, x2: 112, y2: 66, stroke: "#60a5fa", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "path", attrs: { d: "M88 30 L88 20 M83 25 L88 19 L93 25", stroke: "#94a3b8", "stroke-width": 2, fill: "none", "stroke-linecap": "round" } }
  ],
  core: [
    { tag: "line", attrs: { x1: 18, y1: 66, x2: 142, y2: 66, stroke: "#334155", "stroke-width": 2.5, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 30, y1: 63, x2: 112, y2: 48, stroke: "#10b981", "stroke-width": 4, "stroke-linecap": "round" } },
    { tag: "circle", attrs: { cx: 122, cy: 44, r: 6.5, fill: "#10b981" } },
    { tag: "line", attrs: { x1: 108, y1: 49, x2: 108, y2: 64, stroke: "#60a5fa", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "rect", attrs: { x: 64, y: 40, width: 16, height: 8, rx: 3, fill: "none", stroke: "#38bdf8", "stroke-width": 1.6 } }
  ],
  overhead: [
    { tag: "line", attrs: { x1: 20, y1: 70, x2: 140, y2: 70, stroke: "#334155", "stroke-width": 2.5, "stroke-linecap": "round" } },
    { tag: "circle", attrs: { cx: 80, cy: 26, r: 6.5, fill: "#10b981" } },
    { tag: "line", attrs: { x1: 80, y1: 34, x2: 80, y2: 68, stroke: "#94a3b8", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 64, y1: 37, x2: 64, y2: 15, stroke: "#60a5fa", "stroke-width": 3, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 96, y1: 37, x2: 96, y2: 15, stroke: "#60a5fa", "stroke-width": 3, "stroke-linecap": "round" } }
  ],
  mobility: [
    { tag: "line", attrs: { x1: 20, y1: 68, x2: 140, y2: 68, stroke: "#334155", "stroke-width": 2.5, "stroke-linecap": "round" } },
    { tag: "path", attrs: { d: "M36 52 Q80 20 124 52", fill: "none", stroke: "#10b981", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "circle", attrs: { cx: 48, cy: 32, r: 6, fill: "#60a5fa" } },
    { tag: "path", attrs: { d: "M56 36 C74 28, 92 28, 108 38", fill: "none", stroke: "#38bdf8", "stroke-width": 2, "stroke-dasharray": "4 3" } }
  ],
  fullbody: [
    { tag: "line", attrs: { x1: 20, y1: 70, x2: 140, y2: 70, stroke: "#334155", "stroke-width": 2.5, "stroke-linecap": "round" } },
    { tag: "circle", attrs: { cx: 80, cy: 19, r: 7, fill: "#10b981" } },
    { tag: "line", attrs: { x1: 80, y1: 27, x2: 80, y2: 49, stroke: "#10b981", "stroke-width": 3.5, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 62, y1: 32, x2: 98, y2: 32, stroke: "#60a5fa", "stroke-width": 3, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 80, y1: 49, x2: 64, y2: 68, stroke: "#94a3b8", "stroke-width": 3, "stroke-linecap": "round" } },
    { tag: "line", attrs: { x1: 80, y1: 49, x2: 96, y2: 68, stroke: "#94a3b8", "stroke-width": 3, "stroke-linecap": "round" } }
  ]
};

/**
 * Create an accessible inline SVG visual illustrating an exercise's movement pattern.
 * @param {string} [illustrationKey="fullbody"]
 * @param {string} [label="Exercise movement illustration"]
 * @returns {SVGElement}
 */
export function createExerciseIllustration(illustrationKey = "fullbody", label = "Exercise movement illustration") {
  const key = POSE_SHAPES[illustrationKey] ? illustrationKey : "fullbody";
  const svg = svgEl("svg", {
    viewBox: "0 0 160 80",
    class: "exercise-illustration-svg",
    role: "img",
    "aria-label": label
  });

  svg.append(
    svgEl("rect", {
      x: 2,
      y: 2,
      width: 156,
      height: 76,
      rx: 10,
      fill: "rgba(15, 23, 42, 0.45)",
      stroke: "rgba(148, 163, 184, 0.22)"
    })
  );

  for (const shape of POSE_SHAPES[key]) {
    svg.append(svgEl(shape.tag, shape.attrs));
  }

  return svg;
}
