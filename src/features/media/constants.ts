export const PRIVATE_BUCKET = "private-media";
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_REQUEST_BYTES = MAX_FILE_BYTES + 1024 * 1024;
export const MAX_IMAGE_PIXELS = 40_000_000;
export const SUPPORTED_MIME = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
} as const;
export type SupportedMime = keyof typeof SUPPORTED_MIME;
export const MEDIA_ACCEPT = Object.keys(SUPPORTED_MIME).join(",");
export function formatBytes(bytes: number) { return `${(bytes / 1024 / 1024).toFixed(1)} MB`; }
