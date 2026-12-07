// Validate and finish building private exports before sending the first byte.
// Chunking avoids the host's buffered-response limit; it does not weaken archive verification.
export function streamBytes(bytes: Uint8Array, signal?: AbortSignal) {
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (signal?.aborted) { controller.error(new Error("DOWNLOAD_CANCELLED")); return; }
      if (offset >= bytes.byteLength) { controller.close(); return; }
      const end = Math.min(offset + 65536, bytes.byteLength);
      controller.enqueue(bytes.subarray(offset, end));
      offset = end;
    },
  });
}
