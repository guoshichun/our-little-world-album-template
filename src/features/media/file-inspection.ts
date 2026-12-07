import "server-only";
import sharp from "sharp";
import { MAX_FILE_BYTES, MAX_IMAGE_PIXELS, SUPPORTED_MIME, type SupportedMime } from "./constants";

export class InvalidMedia extends Error {}

export function detectMime(bytes: Buffer): SupportedMime | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return "image/png";
  if (["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6))) return "image/gif";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (bytes.toString("ascii", 4, 8) === "ftyp") {
    const size = bytes.readUInt32BE(0);
    if (size < 16 || size > bytes.length || size > 4096) return null;
    const brands = [bytes.toString("ascii", 8, 12)];
    for (let offset = 16; offset + 4 <= size; offset += 4) brands.push(bytes.toString("ascii", offset, offset + 4));
    if (brands.some(brand => ["avif", "avis"].includes(brand))) return "image/avif";
    if (brands.some(brand => ["heic", "heix", "hevc", "hevx", "M4A ", "M4B "].includes(brand))) return null;
    if (brands.includes("qt  ")) return "video/quicktime";
    if (brands.some(brand => ["isom", "iso2", "iso3", "iso4", "iso5", "iso6", "mp41", "mp42", "avc1", "M4V ", "MSNV"].includes(brand))) return "video/mp4";
  }
  if (bytes.subarray(0, 4).equals(Buffer.from([26,69,223,163])) && bytes.subarray(0,4096).includes(Buffer.from("webm"))) return "video/webm";
  return null;
}

export async function inspectMedia(bytes: Buffer, declaredMime: string) {
  if (!bytes.length || bytes.length > MAX_FILE_BYTES) throw new InvalidMedia("文件必须大于 0 且不超过 50 MiB。");
  const mime = detectMime(bytes);
  if (!mime) throw new InvalidMedia("无法识别这个文件，请使用支持的图片或视频格式。");
  if (declaredMime && declaredMime !== mime) throw new InvalidMedia("文件类型与内容不一致，请重新导出后上传。");
  let width: number | null = null, height: number | null = null;
  let thumbnail: Buffer | null = null;
  if (mime.startsWith("image/")) {
    try {
      const image = sharp(bytes, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: "error", sequentialRead: true });
      const metadata = await image.metadata();
      width = metadata.width ?? null;
      height = metadata.pageHeight ?? metadata.height ?? null;
      if (!width || !height || width * height > MAX_IMAGE_PIXELS) throw new Error("dimensions");
      if ((metadata.orientation ?? 1) >= 5) [width, height] = [height, width];
      thumbnail = await image.rotate().resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    } catch { throw new InvalidMedia("图片无法安全解码或尺寸过大，请使用不超过 4000 万像素的完整图片。"); }
  }
  return { mime, extension: SUPPORTED_MIME[mime], width, height, thumbnail };
}
