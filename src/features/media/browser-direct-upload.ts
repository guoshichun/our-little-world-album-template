import { SUPPORTED_MIME } from "./constants";

type Progress = { status: "uploading" | "processing" | "success" | "error" | "uncertain"; progress?: number; message: string };
export class BrowserDirectUpload {
  private prepared: { id: string; url: string } | null = null;
  private uploaded = false;
  constructor(private file: File, private albumId: string) {}

  async run(update: (progress: Progress) => void) {
    const extension = this.file.name.split(".").pop()?.toLowerCase();
    const mime = this.file.type || Object.entries(SUPPORTED_MIME).find(([, value]) => value === extension || (extension === "jpeg" && value === "jpg"))?.[0];
    if (!mime) { update({ status: "error", message: "无法确认文件格式，请导出为支持的格式后重新选择。" }); return; }
    const metadata = { mime, size: this.file.size, album_id: this.albumId, caption: this.file.name.slice(0, 180) };
    update({ status: "uploading", progress: 0, message: "正在准备上传…" });
    try {
      if (!this.prepared) {
        const response = await fetch("/api/media/direct-upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stage: "prepare", ...metadata }), signal: AbortSignal.timeout(20000) });
        const data = await response.json();
        if (response.status !== 201 || typeof data.id !== "string" || typeof data.uploadUrl !== "string") { update({ status: "error", message: typeof data.message === "string" ? data.message : "暂时无法开始上传，请稍后重试。" }); return; }
        const url = new URL(data.uploadUrl);
        if ((url.protocol !== "https:" && !(url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname))) || url.username || url.password) throw new Error("INVALID_UPLOAD_URL");
        this.prepared = { id: data.id, url: data.uploadUrl };
      }
      if (!this.uploaded) {
        const body = new FormData();
        body.set("cacheControl", "0");
        body.append("", new Blob([this.file], { type: mime }), this.file.name);
        const url = this.prepared.url;
        const ok = await new Promise<boolean>(resolve => {
          const request = new XMLHttpRequest();
          request.open("PUT", url); request.timeout = 180000;
          request.upload.onprogress = event => { if (event.lengthComputable) update({ status: "uploading", progress: Math.round(event.loaded / event.total * 100), message: `正在传输 ${Math.round(event.loaded / event.total * 100)}%` }); };
          // A lost reply may leave the new object present. Never overwrite it; finalization verifies its bytes.
          request.onload = () => resolve(request.status >= 200 && request.status < 300 || request.status === 409);
          request.onerror = request.ontimeout = () => resolve(false);
          request.send(body);
        });
        if (!ok) { update({ status: "uncertain", message: "文件传输尚未确认完成，请刷新核对后重试；若上传许可已过期，请重新选择文件。" }); return; }
        this.uploaded = true;
      }
      update({ status: "processing", progress: 100, message: "传输完成，正在校验并保存…" });
      const response = await fetch("/api/media/direct-upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stage: "complete", id: this.prepared.id, ...metadata }), signal: AbortSignal.timeout(60000) });
      const data = await response.json();
      const success = response.status === 201 && typeof data.id === "string";
      update({ status: success ? "success" : data.uncertain ? "uncertain" : "error", message: typeof data.message === "string" ? data.message : "上传结果待确认，请刷新核对。" });
    } catch { update({ status: "uncertain", message: "连接中断或等待超时。请先刷新核对；重试会继续核对同一文件。" }); }
  }
}
