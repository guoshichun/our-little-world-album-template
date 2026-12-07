import { MAX_REQUEST_BYTES } from "./constants";
export const PRIVATE_HEADERS = { "Cache-Control":"private, no-store, max-age=0", "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer" };
export function privateJson(body: unknown, status = 200) { return Response.json(body,{status,headers:PRIVATE_HEADERS}); }

export async function boundedJson(request: Request, limit = 32768): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json") || !request.body) throw new Error("INVALID_JSON");
  if (Number(request.headers.get("content-length") ?? "0") > limit) throw new Error("TOO_LARGE");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); throw new Error("TOO_LARGE"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

export function isSameOriginUpload(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const url = new URL(request.url);
    // NextRequest normalizes loopback URLs to localhost. Host retains the
    // browser's actual authority; do not accept arbitrary forwarded hosts.
    const authority = request.headers.get("host") ?? url.host;
    if (!authority || /[\s\\/@?#,]/.test(authority)) return false;
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    return origin === new URL(url.protocol + "//" + authority).origin;
  } catch {
    return false;
  }
}

export async function boundedMultipart(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith("multipart/form-data;") || !request.body) throw new Error("INVALID_MULTIPART");
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_REQUEST_BYTES) throw new Error("TOO_LARGE");
  const reader = request.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_REQUEST_BYTES) { await reader.cancel(); throw new Error("TOO_LARGE"); }
      chunks.push(new Uint8Array(value));
    }
  } finally { reader.releaseLock(); }
  return new Response(new Blob(chunks),{headers:{"Content-Type":type}}).formData();
}
