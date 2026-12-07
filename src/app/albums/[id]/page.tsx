import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { privateContext } from "@/features/shared/private-data";
import { validUuid } from "@/features/shared/forms";
import { loadSettings,settingsValues } from "@/features/settings/service";
import { loadAlbum } from "@/features/albums/service";
import { changeAlbumState } from "@/features/albums/actions";
import { loadMedia } from "@/features/media/service";
import { MediaGrid } from "@/features/media/media-grid";
import { UploadPanel } from "@/features/media/upload-panel";
import { StateControl } from "@/features/shared/state-control";
import { CollectionEmpty,CollectionPager,DataError } from "@/features/shared/collection-ui";
export const metadata:Metadata={title:"相册里的回忆"};
export default async function AlbumPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{cursor?:string;notice?:string}>}){
  await connection();const context=await privateContext();const {id}=await params;if(!validUuid(id))notFound();const query=await searchParams;
  const [settings,album,photos]=await Promise.all([loadSettings(context),loadAlbum(context,id),loadMedia(context,{albumId:id,cursor:query.cursor})]);
  if(!album.error&&!album.data)notFound();
  return <AppShell authenticated active="/albums" profile={settingsValues(settings.data)}>{album.data?<><div className="page-heading"><div><span className="eyebrow">A CHAPTER OF US</span><h1 className="serif">{album.data.name}</h1><p>{album.data.description||"慢慢收藏属于这一段时光的回忆。"}</p></div><Link href={`/albums/${id}/edit`} className="text-link">编辑相册</Link></div>{query.notice&&["saved","restored"].includes(query.notice)&&<p className="form-feedback success" role="status">相册已{query.notice==="saved"?"保存":"恢复"}。</p>}<UploadPanel albumId={id}/><div className="collection-toolbar"><Link className="text-link" href="/albums">← 返回相册</Link><StateControl id={id} revision={album.data.updated_at} deleted={false} action={changeAlbumState} label="相册" description="移除相册不会删除照片和视频，可在已移除列表中恢复相册。"/></div>{photos.error?<DataError message={photos.error}/>:photos.data.items.length?<><MediaGrid items={photos.data.items}/><CollectionPager next={photos.data.next} base={`/albums/${id}`} current={query.cursor}/></>:<CollectionEmpty title="还没有装进回忆" description="在上方选择第一张照片，或一段想珍藏的视频。"/>}</>:<DataError message={album.error!}/>}</AppShell>;
}
