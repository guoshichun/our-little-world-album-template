"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { createVideoPoster } from "./video-poster";

function useVideoPoster(id: string, thumbnail: boolean) {
  const root = useRef<HTMLDivElement>(null);
  const [poster, setPoster] = useState<string | null>(thumbnail ? "/api/media/" + id + "/asset?variant=thumbnail" : null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | null = null, started = false;
    function start() {
      if (started || controller.signal.aborted || thumbnail) return;
      started = true;
      createVideoPoster(id, controller.signal).then(blob => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setPoster(objectUrl);
      }).catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); start(); }
    }, { rootMargin: "100px" });
    if (!thumbnail && root.current) observer.observe(root.current);
    return () => {
      observer.disconnect();
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, thumbnail]);
  return { root, poster, failed, markFailed: () => setFailed(true) };
}

export function VideoPoster({ id, alt, thumbnail = false }: { id: string; alt: string; thumbnail?: boolean }) {
  const { root, poster, failed, markFailed } = useVideoPoster(id, thumbnail);
  return <div ref={root} className="video-poster">
    {poster && !failed
      ? <Image unoptimized src={poster} alt={alt} width={900} height={900} className="private-image" onError={markFailed}/>
      : <div className="video-placeholder"><Icon name="photo"/><span>{failed ? "封面暂未生成，点击查看视频" : "正在生成视频封面…"}</span></div>}
    <span className="video-play-mark" aria-hidden="true">▶</span>
    <span className="video-type-mark" aria-hidden="true">视频</span>
  </div>;
}

export function PrivateVideo({ id, thumbnail = false }: { id: string; thumbnail?: boolean }) {
  const { root, poster, failed, markFailed } = useVideoPoster(id, thumbnail);
  return <div ref={root} className="private-video">
    <video controls preload="metadata" src={"/api/media/" + id + "/asset"} poster={failed ? undefined : poster ?? undefined} playsInline onError={markFailed}/>
    <p className="field-hint">{failed ? "预览暂不可用。可以尝试播放，或下载原文件查看。" : "浏览器不支持这个视频编码时，可以下载原文件查看。"}</p>
  </div>;
}
