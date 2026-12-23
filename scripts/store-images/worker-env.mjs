// Stands in for the `cloudflare:workers` module. api.mjs fills the global.
export const { env, waitUntil } = globalThis.storeImagesWorker;
