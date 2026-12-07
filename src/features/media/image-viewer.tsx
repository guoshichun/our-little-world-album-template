"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { PrivateImage } from "./private-image";

type Point = { x: number; y: number };
type View = Point & { scale: number };
const INITIAL_VIEW: View = { scale: 1, x: 0, y: 0 };
const MAX_SCALE = 8;

export function ImageViewer({ id, alt, width, height, thumbnail = false }: {
  id: string; alt: string; width: number | null; height: number | null; thumbnail?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(INITIAL_VIEW);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const titleId = useId(), hintId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const imageSize = useRef({ width: width || 900, height: height || 900 });
  const currentView = useRef(INITIAL_VIEW);
  const pointers = useRef(new Map<number, Point>());
  const pinch = useRef<{ distance: number; center: Point; view: View } | null>(null);

  const applyView = useCallback((next: View) => {
    const bounds = stage.current?.getBoundingClientRect();
    const scale = Math.max(1, Math.min(MAX_SCALE, next.scale));
    let x = 0, y = 0;
    if (bounds && scale > 1) {
      const fit = Math.min(bounds.width / imageSize.current.width, bounds.height / imageSize.current.height);
      const maxX = Math.max(0, (imageSize.current.width * fit * scale - bounds.width) / 2);
      const maxY = Math.max(0, (imageSize.current.height * fit * scale - bounds.height) / 2);
      x = Math.max(-maxX, Math.min(maxX, next.x));
      y = Math.max(-maxY, Math.min(maxY, next.y));
    }
    const bounded = { scale, x, y };
    currentView.current = bounded;
    setView(bounded);
  }, []);

  const zoomAt = useCallback((scale: number, point?: Point) => {
    const bounds = stage.current?.getBoundingClientRect();
    if (!bounds) return;
    const previous = currentView.current;
    const nextScale = Math.max(1, Math.min(MAX_SCALE, scale));
    const x = point ? point.x - bounds.left - bounds.width / 2 : 0;
    const y = point ? point.y - bounds.top - bounds.height / 2 : 0;
    const ratio = nextScale / previous.scale;
    applyView({ scale: nextScale, x: x - (x - previous.x) * ratio, y: y - (y - previous.y) * ratio });
  }, [applyView]);

  const resetScale = useCallback(() => {
    const bounds = stage.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height || !window.matchMedia("(max-width:760px), (max-height:500px) and (pointer:coarse)").matches) return 1;
    const x = bounds.width / imageSize.current.width, y = bounds.height / imageSize.current.height;
    return Math.min(MAX_SCALE, Math.max(x, y) / Math.min(x, y));
  }, []);
  const resetView = useCallback(() => applyView({ scale: resetScale(), x: 0, y: 0 }), [applyView, resetScale]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const element = stage.current!;
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
      zoomAt(currentView.current.scale * Math.exp(-delta * 0.002), { x: event.clientX, y: event.clientY });
    }
    let previousWidth = element.clientWidth;
    const resize = new ResizeObserver(() => {
      const widthChanged = Math.abs(element.clientWidth - previousWidth) > 1;
      previousWidth = element.clientWidth;
      if (widthChanged) resetView();
      else applyView(currentView.current);
    });
    resize.observe(element);
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      document.body.style.overflow = previous;
      element.removeEventListener("wheel", wheel);
      resize.disconnect();
    };
  }, [open, applyView, zoomAt, resetView]);

  function openViewer() {
    setLoading(true); setFailed(false); setOpen(true);
    pointers.current.clear(); pinch.current = null;
    dialog.current?.showModal();
    title.current?.focus({ preventScroll: true });
    resetView();
  }

  function beginPointer(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.pointerType === "mouse" && event.button !== 0) || pointers.current.size >= 2 || failed) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = {
        distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
        center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        view: { ...currentView.current },
      };
    }
  }

  function movePointer(event: ReactPointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);
    const bounds = stage.current!.getBoundingClientRect();
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const start = pinch.current;
      const scale = Math.max(1, Math.min(MAX_SCALE, start.view.scale * Math.hypot(b.x - a.x, b.y - a.y) / start.distance));
      const ratio = scale / start.view.scale;
      applyView({
        scale,
        x: (a.x + b.x) / 2 - bounds.left - bounds.width / 2 - (start.center.x - bounds.left - bounds.width / 2 - start.view.x) * ratio,
        y: (a.y + b.y) / 2 - bounds.top - bounds.height / 2 - (start.center.y - bounds.top - bounds.height / 2 - start.view.y) * ratio,
      });
    } else if (currentView.current.scale > 1) {
      applyView({ ...currentView.current, x: currentView.current.x + point.x - previous.x, y: currentView.current.y + point.y - previous.y });
    }
  }

  function endPointer(event: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    pinch.current = null;
  }

  return <>
    <button type="button" className={"image-open" + (thumbnail ? " image-open-thumbnail" : "")} onClick={openViewer} aria-haspopup="dialog" aria-label={"放大查看照片：" + alt}>
      <PrivateImage id={id} alt={alt} thumbnail={thumbnail}/>
      <span className="image-open-hint">点击图片放大查看</span>
    </button>
    <dialog ref={dialog} className="image-lightbox" aria-labelledby={titleId} aria-describedby={hintId} onClose={() => {
      setOpen(false); pointers.current.clear(); pinch.current = null;
    }} onKeyDown={event => {
      if (event.ctrlKey || event.metaKey || event.altKey || failed) return;
      if (["+", "=", "-", "0", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        if (event.key === "+" || event.key === "=") zoomAt(currentView.current.scale * 1.5);
        else if (event.key === "-") zoomAt(currentView.current.scale / 1.5);
        else if (event.key === "0") resetView();
        else {
          const delta: Record<string, Point> = { ArrowLeft: { x: 60, y: 0 }, ArrowRight: { x: -60, y: 0 }, ArrowUp: { x: 0, y: 60 }, ArrowDown: { x: 0, y: -60 } };
          applyView({ ...currentView.current, x: currentView.current.x + delta[event.key].x, y: currentView.current.y + delta[event.key].y });
        }
      }
    }}>
      <header className="image-lightbox-header">
        <h2 ref={title} id={titleId} tabIndex={-1}>仔细看看这一刻</h2>
        <button type="button" className="viewer-button viewer-close" onClick={() => dialog.current?.close()} aria-label="关闭大图">关闭 <span aria-hidden="true">×</span></button>
      </header>
      <div className="image-lightbox-toolbar" aria-label="图片缩放工具">
        <button type="button" className="viewer-button" aria-label="缩小图片" disabled={failed || view.scale <= 1} onClick={() => zoomAt(currentView.current.scale / 1.5)}>−</button>
        <output aria-label="当前缩放比例">{view.scale === 1 ? "适应窗口" : Math.round(view.scale * 100) + "%"}</output>
        <button type="button" className="viewer-button" aria-label="放大图片" disabled={failed || view.scale >= MAX_SCALE} onClick={() => zoomAt(currentView.current.scale * 1.5)}>＋</button>
        <button type="button" className="viewer-button viewer-reset" disabled={failed} onClick={resetView}>还原</button>
      </div>
      <div ref={stage} className={"image-lightbox-stage" + (view.scale > 1 ? " is-zoomed" : "")}
        onPointerDown={beginPointer} onPointerMove={movePointer} onPointerUp={endPointer}
        onPointerCancel={endPointer} onLostPointerCapture={endPointer}
        onDoubleClick={event => {
          if (failed) return;
          if (currentView.current.scale > resetScale() + 0.01) resetView();
          else zoomAt(resetScale() * 2.5, { x: event.clientX, y: event.clientY });
        }}>
        {open && !failed && <Image unoptimized src={"/api/media/" + id + "/asset?retry=" + retry}
          width={width || 900} height={height || 900} alt={alt} className="image-lightbox-photo"
          draggable={false} style={{ transform: "translate(" + view.x + "px," + view.y + "px) scale(" + view.scale + ")" }}
          onLoad={event => {
            const image = event.currentTarget;
            imageSize.current = { width: image.naturalWidth, height: image.naturalHeight };
            setLoading(false); resetView();
          }}
          onError={() => { setLoading(false); setFailed(true); }}/>
        }
        {loading && !failed && <p className="image-lightbox-status" role="status">正在加载原图…</p>}
        {failed && <div className="image-lightbox-status" role="alert"><p>图片暂时未能加载。</p><button type="button" className="viewer-button" onClick={() => {
          setLoading(true); setFailed(false); setRetry(value => value + 1); resetView();
        }}>重新加载图片</button></div>}
      </div>
      <p className="image-lightbox-hint" id={hintId}>滚轮或双指缩放 · 放大后拖动查看 · Esc 退出</p>
    </dialog>
  </>;
}
