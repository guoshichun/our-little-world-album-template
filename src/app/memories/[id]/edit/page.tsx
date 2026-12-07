import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { privateContext } from "@/features/shared/private-data";
import { validUuid } from "@/features/shared/forms";
import { loadSettings,settingsValues } from "@/features/settings/service";
import { loadMemory,memoryAttachments } from "@/features/memories/service";
import { loadMedia,loadMediaByIds } from "@/features/media/service";
import { MemoryForm } from "@/features/memories/memory-form";
import { DataError } from "@/features/shared/collection-ui";
export const metadata:Metadata={title:"编辑回忆"};
export default async function EditMemoryPage({params}:{params:Promise<{id:string}>}){
  await connection();const context=await privateContext();const {id}=await params;if(!validUuid(id))notFound();const [settings,result,links,page]=await Promise.all([loadSettings(context),loadMemory(context,id),memoryAttachments(context,[id]),loadMedia(context)]);if(!result.error&&!result.data)notFound();const selected=await loadMediaByIds(context,links.data.map(item=>item.media_id));selected.data.sort((a,b)=>links.data.findIndex(link=>link.media_id===a.id)-links.data.findIndex(link=>link.media_id===b.id));const choices=[...selected.data,...page.data.items.filter(item=>!selected.data.some(existing=>existing.id===item.id))];const error=result.error||links.error||page.error||selected.error;const entry=result.data;
  return <AppShell authenticated active="/memories" profile={settingsValues(settings.data)}><div className="page-heading"><div><span className="eyebrow">KEEP THE DETAILS</span><h1 className="serif">再添一点故事</h1><p>修改文字或关联照片，保存后会一起更新。</p></div></div><section className="card editor-card narrow-editor">{error?<DataError message={error}/>:entry&&<MemoryForm initial={{id,revision:entry.updated_at,title:entry.title,description:entry.description,happened_on:entry.happened_on,media_ids:selected.data.map(item=>item.id).join(",")}} initialChoices={choices.map(item=>({id:item.id,caption:item.caption,mime_type:item.mime_type}))} selectedIds={selected.data.map(item=>item.id)} nextCursor={page.data.next}/>}</section></AppShell>;
}
