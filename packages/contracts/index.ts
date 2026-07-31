/**
 * @asap/contracts — Platform Readiness Layer v1.0
 *
 * Framework-free engineering contracts extracted from the frozen frontend.
 * Single source of truth for the ASP.NET Core backend implementation.
 *
 * The shared kernel (`common`) is re-exported flat; every bounded context is
 * re-exported as a namespace so identically named DTOs cannot collide.
 */
export * from "./common";

export * as auth from "./auth";
export * as workspace from "./workspace";
export * as project from "./project";
export * as mission from "./mission";
export * as scan from "./scan";
export * as finding from "./finding";
export * as remediation from "./remediation";
export * as automation from "./automation";
export * as security from "./security";
export * as quality from "./quality";
export * as ai from "./ai";
export * as seo from "./seo";
export * as release from "./release";
export * as reports from "./reports";
export * as notifications from "./notifications";
export * as search from "./search";
export * as team from "./team";
export * as settings from "./settings";
