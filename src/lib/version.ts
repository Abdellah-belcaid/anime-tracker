/**
 * App version from package.json, injected at build time by vite.config.ts (`define`).
 * The typeof guard keeps the app working on a dev server started before that setting existed
 * (Vite only reads its config at startup).
 */
export const APP_VERSION: string = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev";
