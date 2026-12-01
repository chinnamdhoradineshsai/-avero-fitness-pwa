/**
 * AVERO — DOM Utility Helpers
 * Provides safe, concise DOM creation and querying without global pollution.
 */

/**
 * Query a single element within a root node.
 * @param {string} selector
 * @param {ParentNode} [root=document]
 * @returns {Element|null}
 */
export function qs(selector, root = document) {
  return root.querySelector(selector);
}

/**
 * Query all matching elements within a root node as an array.
 * @param {string} selector
 * @param {ParentNode} [root=document]
 * @returns {Element[]}
 */
export function qsa(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

/**
 * Create an element with optional attributes, text, and child nodes.
 * @param {string} tag
 * @param {Object} [options]
 * @param {string} [options.className]
 * @param {string} [options.text]
 * @param {Record<string, string>} [options.attrs]
 * @param {Array<Node|string>} [options.children]
 * @returns {HTMLElement}
 */
export function createElement(tag, options = {}) {
  const el = document.createElement(tag);

  if (options.className) {
    el.className = options.className;
  }

  if (options.text !== undefined) {
    el.textContent = options.text;
  }

  if (options.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) {
      if (value !== undefined && value !== null) {
        el.setAttribute(key, String(value));
      }
    }
  }

  if (Array.isArray(options.children)) {
    for (const child of options.children) {
      if (child === null || child === undefined) continue;
      el.append(
        typeof child === "string" ? document.createTextNode(child) : child
      );
    }
  }

  if (options.bind && typeof options.bind === "object") {
    for (const [evtName, handler] of Object.entries(options.bind)) {
      if (typeof handler === "function") {
        el.addEventListener(evtName, handler);
      }
    }
  }

  return el;
}

/**
 * Remove all child nodes from a container element.
 * @param {Element} element
 */
export function clearElement(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

