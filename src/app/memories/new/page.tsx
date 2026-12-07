import type { Metadata } from "next";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings,settingsValues } from "@/features/settings/service";
import { loadMedia } from "@/features/media/service";
import { MemoryForm } from "@/features/memories/memory-form";
import { DataError } from "@/features/shared/collection-ui";
import { todayInTimezone } from "@/lib/dates";
export const metadata:Metadata={title:"记录回忆"};
export default async function NewMemoryPage(){await connection();const context=await privateContext();const [settings,media]=await Promise.all([loadSettings(context),loadMedia(context)]);const profile=settingsValues(settings.data);return <AppShell authenticated active="/memories" profile={profile}><div className="page-heading"><div><span className="eyebrow">WRITE A LITTLE STORY</span><h1 className="serif">把这一天，写进故事里</h1><p>文字和照片，留下属于我们的一页。</p></div></div><section className="card editor-card narrow-editor">{media.error?<DataError message={media.error}/>:<MemoryForm initial={{id:"",revision:"",title:"",description:"",happened_on:todayInTimezone(profile.timezone),media_ids:""}} initialChoices={media.data.items.map(item=>({id:item.id,caption:item.caption,mime_type:item.mime_type}))} selectedIds={[]} nextCursor={media.data.next}/>}</section></AppShell>;}
