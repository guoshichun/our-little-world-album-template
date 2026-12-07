import { DOWNLOAD_UUID, PRIVATE_DOWNLOAD_MAX_BYTES, PRIVATE_DOWNLOAD_PART_BYTES, PRIVATE_DOWNLOAD_TTL_MS, downloadDescriptor, type DownloadDescriptor } from "./private-download-contract";

export type PrivateDownloadStore = {
  setJSON(key: string, value: unknown): Promise<unknown>;
  set(key: string, value: Uint8Array): Promise<unknown>;
  get(key: string, options: { type: "json" }): Promise<unknown>;
  get(key: string, options: { type: "arrayBuffer" }): Promise<ArrayBuffer | null>;
  delete(key: string): Promise<unknown>;
  list(options: { paginate: true }): AsyncIterable<{ blobs: { key: string }[] }>;
};
type Hash = (bytes: Uint8Array) => string | Promise<string>;
type StoredDownload = DownloadDescriptor & { owner: string; ready: boolean; partHashes: string[] };

function prefix(owner: string, id: string) {
  if (!DOWNLOAD_UUID.test(owner) || !DOWNLOAD_UUID.test(id)) throw new Error("INVALID_PRIVATE_DOWNLOAD");
  return `${owner}/${id}/`;
}
async function erase(store: PrivateDownloadStore, owner: string, id: string, count: number) {
  const key = prefix(owner, id);
  if (!Number.isSafeInteger(count) || count < 1 || count > Math.ceil(PRIVATE_DOWNLOAD_MAX_BYTES / PRIVATE_DOWNLOAD_PART_BYTES)) throw new Error("INVALID_PRIVATE_DOWNLOAD");
  for (let i = 0; i < count; i += 4) await Promise.all(Array.from({ length: Math.min(4, count - i) }, (_, n) => store.delete(`${key}part-${i + n}`)));
  await store.delete(key + "index");
}

export async function preparePrivateDownload(store: PrivateDownloadStore, input: { owner: string; id: string; bytes: Uint8Array; filename: string; contentType: string; hash: Hash; now?: number }): Promise<DownloadDescriptor> {
  const key = prefix(input.owner, input.id), now = input.now ?? Date.now();
  const descriptor = downloadDescriptor({ format: "our-little-world-private-download", version: 1, id: input.id,
    bytes: input.bytes.length, partBytes: PRIVATE_DOWNLOAD_PART_BYTES, parts: Math.ceil(input.bytes.length / PRIVATE_DOWNLOAD_PART_BYTES),
    sha256: await input.hash(input.bytes), filename: input.filename, contentType: input.contentType, expiresAt: new Date(now + PRIVATE_DOWNLOAD_TTL_MS).toISOString() });
  if (!descriptor) throw new Error("INVALID_PRIVATE_DOWNLOAD");
  const stored: StoredDownload = { ...descriptor, owner: input.owner, ready: false, partHashes: [] };
  // Write the expiring index first so interrupted uploads are discoverable by cleanup.
  await store.setJSON(key + "index", stored);
  try {
    for (let i = 0; i < descriptor.parts; i++) {
      const part = input.bytes.subarray(i * descriptor.partBytes, Math.min(input.bytes.length, (i + 1) * descriptor.partBytes));
      stored.partHashes.push(await input.hash(part));
      await store.set(`${key}part-${i}`, part);
    }
    stored.ready = true;
    await store.setJSON(key + "index", stored);
    return descriptor;
  } catch (error) {
    await erase(store, input.owner, input.id, descriptor.parts).catch(() => undefined);
    throw error;
  }
}

async function indexFor(store: PrivateDownloadStore, owner: string, id: string, now: number): Promise<StoredDownload | null> {
  const value = await store.get(prefix(owner, id) + "index", { type: "json" }) as StoredDownload | null;
  const descriptor = downloadDescriptor(value);
  if (!descriptor || value?.owner !== owner || value.id !== id || Date.parse(descriptor.expiresAt) <= now
    || value.ready !== true || !Array.isArray(value.partHashes) || value.partHashes.length !== descriptor.parts
    || !value.partHashes.every(hash => typeof hash === "string" && /^[0-9a-f]{64}$/.test(hash))) return null;
  return value;
}

export async function readPrivateDownloadPart(store: PrivateDownloadStore, owner: string, id: string, part: number, hash: Hash, now = Date.now()) {
  const index = await indexFor(store, owner, id, now);
  if (!index || !Number.isSafeInteger(part) || part < 0 || part >= index.parts) return null;
  const buffer = await store.get(`${prefix(owner, id)}part-${part}`, { type: "arrayBuffer" });
  if (!buffer) return null;
  const bytes = new Uint8Array(buffer), expected = Math.min(index.partBytes, index.bytes - part * index.partBytes);
  if (bytes.length !== expected || await hash(bytes) !== index.partHashes[part]) throw new Error("PRIVATE_DOWNLOAD_CORRUPT");
  return bytes;
}

export async function removePrivateDownload(store: PrivateDownloadStore, owner: string, id: string, now = Date.now()) {
  const index = await indexFor(store, owner, id, now);
  if (!index) return false;
  await erase(store, owner, id, index.parts);
  return true;
}

export async function cleanExpiredPrivateDownloads(store: PrivateDownloadStore, now = Date.now()) {
  let inspected = 0, removed = 0;
  const started = Date.now();
  for await (const page of store.list({ paginate: true })) {
    for (const blob of page.blobs) {
      if (Date.now() - started > 20000 || inspected >= 100) return { inspected, removed };
      const match = /^([0-9a-f-]{36})\/([0-9a-f-]{36})\/index$/.exec(blob.key);
      if (!match || !DOWNLOAD_UUID.test(match[1]) || !DOWNLOAD_UUID.test(match[2])) continue;
      inspected++;
      const value = await store.get(blob.key, { type: "json" }) as StoredDownload | null;
      const descriptor = downloadDescriptor(value);
      if (!descriptor || value?.owner !== match[1] || descriptor.id !== match[2] || Date.parse(descriptor.expiresAt) > now) continue;
      await erase(store, match[1], match[2], descriptor.parts);
      removed++;
    }
  }
  return { inspected, removed };
}
