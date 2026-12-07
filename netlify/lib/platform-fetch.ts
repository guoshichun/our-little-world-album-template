type NextFetch = typeof globalThis.fetch & { _nextOriginalFetch?: typeof globalThis.fetch };

// Blob I/O must not re-enter Next's own Blob-backed data-cache implementation.
// The platform adapter uses the same original-fetch/internal-request escape hatch.
export function platformFetch(input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) {
  const current = globalThis.fetch as NextFetch;
  const native = current._nextOriginalFetch ?? current;
  const options = { ...init, cache: "no-store" as const, next: { ...init?.next, internal: true } };
  return native(input, options);
}

export function boundedPlatformFetch(timeoutMs = 25000): typeof fetch {
  const deadline = AbortSignal.timeout(timeoutMs);
  return async (input, init) => {
    if (deadline.aborted) return new Response(null, { status: 408 });
    const signal = init?.signal ? AbortSignal.any([deadline, init.signal]) : deadline;
    try { return await platformFetch(input, { ...init, signal }); }
    catch (error) {
      // 408 is not retried by the SDK. The store converts it to an error, so the
      // private route can return its normal failure response before Lambda times out.
      if (deadline.aborted || init?.signal?.aborted) return new Response(null, { status: 408 });
      throw error;
    }
  };
}
