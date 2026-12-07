import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { privateContext } from "@/features/shared/private-data";
import { validUuid } from "@/features/shared/forms";
import { loadSettings,settingsValues } from "@/features/settings/service";
import { albumChoices } from "@/features/albums/service";
import { loadMediaItem } from "@/features/media/service";
import { ImageViewer } from "@/features/media/image-viewer";
import { PrivateVideo } from "@/features/media/private-video";
import { MediaControls,MediaEditForm } from "@/features/media/media-controls";
import { DataError } from "@/features/shared/collection-ui";
import { formatBytes } from "@/features/media/constants";
export const metadata:Metadata={title:"回忆详情"};
export default async function PhotoPage({params}:{params:Promise<{id:string}>}){
  await connection();const context=await privateContext();const {id}=await params;if(!validUuid(id))notFound();const [settings,result,albums]=await Promise.all([loadSettings(context),loadMediaItem(context,id,true),albumChoices(context)]);if(!result.error&&!result.data)notFound();const item=result.data;
  return <AppShell authenticated active="/albums" profile={settingsValues(settings.data)}><div className="page-heading"><div><span className="eyebrow">A MOMENT TO KEEP</span><h1 className="serif">{item?.deleted_at?"已移除的回忆":"这一刻，值得珍藏"}</h1><p>{item?`${item.mime_type.startsWith("image/")?"照片":"视频"} · ${formatBytes(item.byte_size)}`:""}</p></div><Link href="/photos" className="text-link">回到照片与视频</Link></div>{item?<>{!item.deleted_at?<section className="card media-viewer">{item.mime_type.startsWith("image/")?<ImageViewer id={id} alt={item.caption||"我们的照片"} width={item.width} height={item.height}/>:<PrivateVideo key={id} id={id} thumbnail={!!item.thumbnail_path}/>}<a className="text-link" href={`/api/media/${id}/asset?download=1`}>下载原文件</a></section>:<p className="setup-note">这份回忆已从正常列表隐藏。恢复后可以重新浏览和下载。</p>}<MediaControls item={item}/>{!item.deleted_at&&(albums.error?<DataError message={albums.error}/>:<MediaEditForm initial={{id,revision:item.updated_at,caption:item.caption,taken_on:item.taken_on??"",album_id:item.album_id??""}} albums={albums.data}/>)}</>:<DataError message={result.error!}/>}</AppShell>;
}


