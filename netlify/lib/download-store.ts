import { getStore } from "@netlify/blobs";
import type { PrivateDownloadStore } from "../../src/features/archive/private-download-core";
import { boundedPlatformFetch } from "./platform-fetch.ts";

export function netlifyPrivateDownloadStore(): PrivateDownloadStore {
  const store = getStore({ name: "our-little-world-private-downloads", consistency: "strong", fetch: boundedPlatformFetch() });
  return {
    setJSON: (key, value) => store.setJSON(key, value),
    set: (key, value) => store.set(key, Uint8Array.from(value).buffer),
    get: store.get.bind(store),
    delete: key => store.delete(key),
    list: options => store.list(options),
  };
}
