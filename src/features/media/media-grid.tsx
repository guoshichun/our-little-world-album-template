import Link from "next/link";
import type { Media } from "@/types/database";
import { Icon } from "@/components/ui/icon";
import { ImageViewer } from "./image-viewer";
import { VideoPoster } from "./private-video";
import { formatCalendarDate } from "@/lib/dates";

export function MediaGrid({ items }: { items: Media[] }) {
  return <div className="photo-grid">{items.map(item => {
    const detail = "/photos/" + item.id;
    return <article className="card photo-card" key={item.id}>
      <div className="photo-frame">
        {!item.deleted_at && item.mime_type.startsWith("image/")
          ? <ImageViewer id={item.id} alt={item.caption || "我们的照片"} width={item.width} height={item.height} thumbnail/>
          : <Link href={detail} className="photo-detail-preview" aria-label={item.deleted_at ? "查看已移除记录" : "查看视频"}>
            {item.deleted_at
              ? <div className="video-placeholder"><Icon name="photo"/><span>恢复后可查看原文件</span></div>
              : <VideoPoster id={item.id} alt={item.caption || "视频封面"} thumbnail={!!item.thumbnail_path}/>}
          </Link>}
        {item.is_favorite && <span className="favorite-mark" aria-label="已收藏">♥</span>}
        {item.deleted_at && <span className="media-badge">已移除</span>}
      </div>
      <Link href={detail} className="photo-caption">
        <strong>{item.caption || "一份小小回忆"}</strong>
        {item.taken_on && <span>{formatCalendarDate(item.taken_on)}</span>}
        <span>查看详情</span>
      </Link>
    </article>;
  })}</div>;
}
