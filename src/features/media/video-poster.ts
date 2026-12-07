const MAX_DECODERS = 2;
const MAX_POSTER_EDGE = 900;
const MAX_VIDEO_PIXELS = 40_000_000;
const FRAME_TIMEOUT_MS = 12_000;
type Job = { start: () => void; cancel: () => void };
const queue: Job[] = [];
let running = 0;

function pump() {
  while (running < MAX_DECODERS && queue.length) queue.shift()!.start();
}

// Frames stay in browser memory. No generated image is uploaded or published.
export function createVideoPoster(id: string, signal: AbortSignal): Promise<Blob> {
  if (signal.aborted) return Promise.reject(new Error("POSTER_ABORTED"));
  return new Promise((resolve, reject) => {
    const job: Job = {
      cancel() {
        const index = queue.indexOf(job);
        if (index >= 0) {
          queue.splice(index, 1);
          signal.removeEventListener("abort", job.cancel);
          reject(new Error("POSTER_ABORTED"));
        }
      },
      start() {
        running++;
        captureFrame(id, signal).then(resolve, reject).finally(() => {
          running--;
          signal.removeEventListener("abort", job.cancel);
          pump();
        });
      },
    };
    signal.addEventListener("abort", job.cancel, { once: true });
    queue.push(job);
    pump();
  });
}

function captureFrame(id: string, signal: AbortSignal): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    let settled = false, drawing = false, target: number | null = null;
    function cleanup() {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      video.onloadedmetadata = video.onloadeddata = video.onseeked = video.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    function fail() {
      if (settled) return;
      settled = true; cleanup(); reject(new Error("POSTER_UNAVAILABLE"));
    }
    function abort() {
      if (settled) return;
      settled = true; cleanup(); reject(new Error("POSTER_ABORTED"));
    }
    function draw() {
      if (settled || drawing || signal.aborted || target === null || video.seeking || video.readyState < 2) return;
      drawing = true;
      try {
        const width = video.videoWidth, height = video.videoHeight;
        if (!width || !height || width * height > MAX_VIDEO_PIXELS) { fail(); return; }
        const ratio = Math.min(1, MAX_POSTER_EDGE / Math.max(width, height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * ratio));
        canvas.height = Math.max(1, Math.round(height * ratio));
        const context = canvas.getContext("2d");
        if (!context) { fail(); return; }
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        video.pause();
        canvas.toBlob(blob => {
          if (settled) return;
          if (!blob) { fail(); return; }
          settled = true; cleanup(); resolve(blob);
        }, "image/webp", 0.82);
      } catch { fail(); }
    }
    const timer = setTimeout(fail, FRAME_TIMEOUT_MS);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) { abort(); return; }
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.onloadedmetadata = () => {
      if (!video.videoWidth || !video.videoHeight || video.videoWidth * video.videoHeight > MAX_VIDEO_PIXELS) { fail(); return; }
      target = Number.isFinite(video.duration) && video.duration > 0 ? Math.min(0.5, video.duration / 10) : 0;
      try { video.currentTime = target; draw(); } catch { fail(); }
    };
    video.onloadeddata = draw;
    video.onseeked = draw;
    video.onerror = fail;
    video.src = "/api/media/" + encodeURIComponent(id) + "/asset";
    video.load();
  });
}
