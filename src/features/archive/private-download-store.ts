import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { preparePrivateDownload } from "./private-download-core";
import { netlifyPrivateDownloadStore } from "../../../netlify/lib/download-store";

export const PRIVATE_DOWNLOAD_STORE = "our-little-world-private-downloads";
export const downloadHash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
export function privateDownloadStore() {
  // Platform SDK handles its own scoped credentials. No token is read, returned or logged here.
  return netlifyPrivateDownloadStore();
}
export async function savePrivateDownload(owner: string, bytes: Uint8Array, filename: string, contentType: string) {
  return preparePrivateDownload(privateDownloadStore(), { owner, id: randomUUID(), bytes, filename, contentType, hash: downloadHash });
}
