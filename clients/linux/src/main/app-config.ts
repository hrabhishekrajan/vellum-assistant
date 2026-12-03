/**
 * Shared application identity constants for the main process.
 *
 * `APP_PROTOCOL` and `APP_HOST` define the custom scheme the packaged
 * renderer is served from; `index.ts` registers it privileged and serves
 * `resources/web-dist` through it, and `main-window.ts` derives the
 * BrowserWindow load URL and the same-origin navigation guard from it.
 */

export const APP_PROTOCOL = "app";
export const APP_HOST = "mementra.ai";

declare const __MEMENTRA_BUILD_SHA__: string;
declare const __MEMENTRA_ENVIRONMENT__: string;

export const LINUX_RELEASE_INFO = {
  commitSha:
    typeof __MEMENTRA_BUILD_SHA__ === "string" ? __MEMENTRA_BUILD_SHA__ : "unknown",
  releaseChannel:
    typeof __MEMENTRA_ENVIRONMENT__ === "string"
      ? __MEMENTRA_ENVIRONMENT__
      : "production",
};

const DEV_SERVER_FALLBACK_URL = "http://localhost:5173/assistant";

export const RENDERER_BASE_PROD = `${APP_PROTOCOL}://${APP_HOST}/assistant`;

export const getDevRendererBase = (): string =>
  (process.env.MEMENTRA_DEV_URL ?? DEV_SERVER_FALLBACK_URL).replace(/\/+$/, "");

export const getRendererBase = (isPackaged: boolean): string =>
  usesAppProtocolRenderer(isPackaged)
    ? RENDERER_BASE_PROD
    : getDevRendererBase();

export const usesAppProtocolRenderer = (isPackaged: boolean): boolean =>
  isPackaged || process.env.MEMENTRA_LOCAL_RENDERER === "true";

export const getRendererRootUrl = (isPackaged: boolean): string =>
  usesAppProtocolRenderer(isPackaged)
    ? RENDERER_BASE_PROD
    : `${getDevRendererBase()}/`;
