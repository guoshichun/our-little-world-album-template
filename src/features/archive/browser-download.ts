import { downloadDescriptor } from "./private-download-contract";

class PartTransferError extends Error {
  constructor(message: string, readonly retryable: boolean) { super(message); }
}

async function boundedPart(response: Response, expected: number) {
  if (!response.ok || response.redirected) {
    await response.body?.cancel();
    throw new PartTransferError("备份下载未完成，请重新下载。", !response.redirected && [408, 429, 500, 502, 503, 504].includes(response.status));
  }
  if (!response.body) throw new PartTransferError("备份传输不完整，本次未保存。", true);
  if (Number(response.headers.get("content-length") ?? "0") > expected) { await response.body.cancel(); throw new PartTransferError("备份大小不匹配，本次未保存。", false); }
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > expected) { await reader.cancel(); throw new PartTransferError("备份大小不匹配，本次未保存。", false); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  if (length !== expected) throw new PartTransferError("备份传输不完整，本次未保存。", true);
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) { bytes.set(chunk, at); at += chunk.length; }
  return bytes;
}

async function readPart(transport: typeof fetch, url: string, expected: number, signal: AbortSignal) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await transport(url, { credentials: "same-origin", cache: "no-store", redirect: "error", signal });
      return await boundedPart(response, expected);
    } catch (error) {
      if (signal.aborted || attempt >= 2 || (error instanceof PartTransferError && !error.retryable)) throw error;
    }
  }
}

export async function readExportDownload(response: Response, signal: AbortSignal, transport: typeof fetch = fetch) {
  if (response.status !== 202) {
    const filename = response.headers.get("content-disposition")?.match(/filename="([A-Za-z0-9_.-]+)"/)?.[1] ?? "our-little-world-backup";
    return { blob: await response.blob(), filename };
  }
  const descriptor = downloadDescriptor(await response.json());
  if (!descriptor) throw new Error("备份下载信息不正确，请重试。");
  const bytes = new Uint8Array(descriptor.bytes);
  for (let part = 0; part < descriptor.parts; part++) {
    const chunk = await readPart(transport, `/api/exports/download/${descriptor.id}?part=${part}`, Math.min(descriptor.partBytes, descriptor.bytes - part * descriptor.partBytes), signal);
    bytes.set(chunk, part * descriptor.partBytes);
  }
  const actual = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), byte => byte.toString(16).padStart(2, "0")).join("");
  if (actual !== descriptor.sha256) throw new Error("备份完整性核对未通过，本次未保存，请重新下载。");
  // Cleanup only after the complete file has passed verification. Failure leaves the expiry cleanup to retry.
  await transport(`/api/exports/download/${descriptor.id}`, { method: "DELETE", credentials: "same-origin", cache: "no-store", redirect: "error", signal }).catch(() => undefined);
  return { blob: new Blob([bytes], { type: descriptor.contentType }), filename: descriptor.filename };
}
