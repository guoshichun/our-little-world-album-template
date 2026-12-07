"use client";
import { useRef, useState } from "react";
import { readExportDownload } from "./browser-download";

export function ExportPanel() {
  const [pending, setPending] = useState<string | null>(null), [message, setMessage] = useState("");
  const downloading = useRef(false);
  async function download(kind: string) {
    if (downloading.current) return;
    downloading.current = true;
    setPending(kind); setMessage("");
    try {
      const signal = AbortSignal.timeout(300000);
      const response = await fetch("/api/exports?kind=" + kind, { method: "POST", credentials: "same-origin", cache: "no-store", redirect: "error", signal });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message ?? "导出未完成，请稍后重试。");
      }
      const { blob, filename } = await readExportDownload(response, signal), url = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setMessage("已发起下载，请在浏览器下载列表或手机文件中确认保存完成。");
    } catch (error) { setMessage(error instanceof Error && error.name !== "TimeoutError" && error.name !== "TypeError" ? error.message : "连接中断或等待超时，导出未完成，请稍后重试。"); }
    finally { downloading.current = false; setPending(null); }
  }
  return <section className="card editor-card"><h2 className="serif">把珍贵的日常留一份</h2><p>资料 JSON 包含网站设置与全部栏目的内容，也保留已移除记录。媒体 ZIP 包含图片与视频原件、已有缩略图、同一份资料与文件校验清单。</p><div className="archive-export-actions">{[["data", "下载资料 JSON"], ["manifest", "下载媒体清单"], ["media", "下载媒体备份 ZIP"]].map(([kind, label]) => <button key={kind} type="button" className="action-button secondary" disabled={!!pending} onClick={() => download(kind)}>{pending === kind ? "正在准备下载…" : label}</button>)}</div><p role="status" aria-live="polite">{message}</p><p className="field-hint">单次资料最多 25,000 行 / 24 MiB；媒体 ZIP 最多 128 个文件 / 64 MiB。超出上限会明确停止，不会提供缺文件的成功备份。备份期间请暂停其他页面编辑。</p></section>;
}
