import { cleanExpiredPrivateDownloads } from "../../src/features/archive/private-download-core";
import { netlifyPrivateDownloadStore } from "../lib/download-store";

export default async function cleanupPrivateExports() {
  const store = netlifyPrivateDownloadStore();
  const result = await cleanExpiredPrivateDownloads(store);
  return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

export const config = { schedule: "17 * * * *" };
