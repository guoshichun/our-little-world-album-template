import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings,settingsValues } from "@/features/settings/service";
import { albumChoices } from "@/features/albums/service";
import { loadMedia } from "@/features/media/service";
import { MediaGrid } from "@/features/media/media-grid";
import { UploadPanel } from "@/features/media/upload-panel";
import { CollectionEmpty,CollectionPager,CollectionTabs,DataError } from "@/features/shared/collection-ui";
export const metadata:Metadata={title:"照片与视频"};
export default async function PhotosPage({searchParams}:{searchParams:Promise<{view?:string;cursor?:string}>}){
  await connection();const context=await privateContext();const query=await searchParams;const view=["favorites","trash"].includes(query.view??"")?query.view:undefined;
  const [settings,photos,albums]=await Promise.all([loadSettings(context),loadMedia(context,{view,cursor:query.cursor}),albumChoices(context)]);
  return <AppShell authenticated active="/albums" profile={settingsValues(settings.data)}><div className="page-heading"><div><span className="eyebrow">OUR LITTLE COLLECTION</span><h1 className="serif">日子里的光与影</h1><p>所有想留住的瞬间，都有一个归处。</p></div><Link href="/albums" className="text-link">回到相册</Link></div>{!view&&(albums.error?<DataError message={albums.error}/>:<UploadPanel albums={albums.data}/>)}<CollectionTabs base="/photos" view={view} media/>{photos.error?<DataError message={photos.error}/>:photos.data.items.length?<><MediaGrid items={photos.data.items}/><CollectionPager next={photos.data.next} base={view?`/photos?view=${view}`:"/photos"} current={query.cursor}/></>:<CollectionEmpty title={view==="trash"?"这里还没有已移除的照片":view==="favorites"?"还没有收藏的瞬间":"第一份回忆，从这里开始"} description={view==="trash"?"移除的内容可以在详情页恢复，原文件仍会保留。":view==="favorites"?"打开一张照片或视频，就可以把它加入收藏。":"在上方选择想保存的照片或视频。"}/>}</AppShell>;
}
