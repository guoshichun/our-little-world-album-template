import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { Icon } from "@/components/ui/icon";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings,settingsValues } from "@/features/settings/service";
import { loadMemories,memoryAttachments } from "@/features/memories/service";
import { changeMemoryState } from "@/features/memories/actions";
import { loadMediaByIds } from "@/features/media/service";
import { PrivateImage } from "@/features/media/private-image";
import { VideoPoster } from "@/features/media/private-video";
import { CollectionTabs,CollectionEmpty,CollectionPager,DataError } from "@/features/shared/collection-ui";
import { StateControl } from "@/features/shared/state-control";
import { formatCalendarDate } from "@/lib/dates";
export const metadata:Metadata={title:"恋爱时间轴"};
export default async function MemoriesPage({searchParams}:{searchParams:Promise<{view?:string;cursor?:string;notice?:string}>}){
  await connection();const context=await privateContext();const query=await searchParams;const view=query.view==="trash"?"trash":undefined;
  const [settings,result]=await Promise.all([loadSettings(context),loadMemories(context,{view,cursor:query.cursor})]);
  const attachments=await memoryAttachments(context,result.data.items.map(item=>item.id));const media=await loadMediaByIds(context,Array.from(new Set(attachments.data.map(item=>item.media_id))));
  return <AppShell authenticated active="/memories" profile={settingsValues(settings.data)}><div className="page-heading"><div><span className="eyebrow">THE STORY GOES ON</span><h1 className="serif">沿着日子，慢慢回望</h1><p>把照片之外的故事，也写给未来的我们。</p></div><Link href="/memories/new" className="action-button"><Icon name="plus"/>记录一段回忆</Link></div><CollectionTabs base="/memories" view={view}/>{query.notice&&["saved","removed","restored"].includes(query.notice)&&<p className="form-feedback success" role="status">{query.notice==="saved"?"这段回忆已保存。":query.notice==="restored"?"回忆已恢复。":"回忆已移入已移除列表。"}</p>}{result.error?<DataError message={result.error}/>:!result.data.items.length?<CollectionEmpty title={view?"还没有已移除的回忆":"故事，从第一段回忆开始"} description="写下一件小事，或关联几张已经上传的照片。" icon="timeline" href={view?"/memories":"/memories/new"} label={view?"回到时间轴":"记录我们的第一段回忆"}/>:<>{(attachments.error||media.error)&&<DataError message={attachments.error||media.error!}/>}<div className="memory-timeline">{result.data.items.map(item=>{const attached=attachments.data.filter(link=>link.memory_id===item.id).map(link=>media.data.find(photo=>photo.id===link.media_id)).filter(photo=>!!photo);return <article className="timeline-entry" key={item.id}><div className="timeline-date">{formatCalendarDate(item.happened_on)}</div><section className="card timeline-card"><h2 className="serif">{item.title}</h2>{item.description&&<p className="memory-body">{item.description}</p>}{!view&&attached.length>0&&<div className="memory-photos">{attached.map(photo=><Link key={photo.id} href={`/photos/${photo.id}`}>{photo.mime_type.startsWith("image/")?<PrivateImage id={photo.id} alt={photo.caption||"关联照片"}/>:<VideoPoster id={photo.id} alt={photo.caption||"视频封面"} thumbnail={!!photo.thumbnail_path}/>}</Link>)}</div>}<div className="anniversary-actions">{!view?<Link className="text-link" href={`/memories/${item.id}/edit`}>编辑回忆</Link>:<span/>}<StateControl id={item.id} revision={item.updated_at} deleted={!!item.deleted_at} action={changeMemoryState} label="回忆"/></div></section></article>;})}</div><CollectionPager next={result.data.next} base={view?"/memories?view=trash":"/memories"} current={query.cursor}/></>}</AppShell>;
}

