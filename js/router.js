/**
 * AVERO — Client-Side Hash Router
 * By RaynTech
 */

import { APP_CONFIG } from "./config/app.config.js";
import { clearElement } from "./utils/dom.js";

export class Router {
  constructor({ outlet, pages, onRouteChange }) {
    this.outlet = outlet;
    this.pages = pages;
    this.onRouteChange = onRouteChange;
    this.currentView = null;
    this.handleHashChange = this.handleHashChange.bind(this);
  }

  start() {
    window.addEventListener("hashchange", this.handleHashChange);
    this.handleHashChange();
  }

  destroy() {
    if (this.currentView && typeof this.currentView._dispose === "function") {
      this.currentView._dispose();
      this.currentView = null;
    }
    window.removeEventListener("hashchange", this.handleHashChange);
  }

  resolveRoute() {
    const rawHash = window.location.hash.replace(/^#\/?/, "").trim();
    if (!rawHash) {
      return { routeId: APP_CONFIG.defaultRoute, param: "" };
    }
    const [baseAndParam, queryPart] = rawHash.split("?");
    const [baseRoute, ...restSegments] = baseAndParam.split("/");
    const paramFromPath = restSegments.join("/").trim();
    const paramFromQuery = queryPart
      ? new URLSearchParams(queryPart).get("id") || ""
      : "";
    const candidateId = baseRoute.trim();
    if (candidateId && Object.prototype.hasOwnProperty.call(this.pages, candidateId)) {
      return {
        routeId: candidateId,
        param: decodeURIComponent(paramFromPath || paramFromQuery || "")
      };
    }
    return { routeId: APP_CONFIG.defaultRoute, param: "" };
  }

  resolveRouteId() {
    return this.resolveRoute().routeId;
  }

  handleHashChange() {
    const { routeId, param } = this.resolveRoute();
    const renderPage = this.pages[routeId];
    if (!renderPage) return;

    if (this.currentView && typeof this.currentView._dispose === "function") {
      try {
        this.currentView._dispose();
      } catch (err) {
        console.warn("[AVERO:router.dispose]", err);
      }
    }

    clearElement(this.outlet);
    const nextView = renderPage({ param, routeId });
    this.currentView = nextView || null;
    if (nextView) {
      this.outlet.append(nextView);
    }

    const allRoutes = [
      ...APP_CONFIG.routes,
      ...(APP_CONFIG.secondaryRoutes || [])
    ];
    const routeMeta = allRoutes.find((r) => r.id === routeId);
    if (routeMeta) {
      document.title = routeMeta.title;
    }

    if (typeof this.onRouteChange === "function") {
      this.onRouteChange(routeId, param);
    }
  }
}
