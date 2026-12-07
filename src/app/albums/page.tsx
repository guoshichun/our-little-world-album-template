import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { Icon } from "@/components/ui/icon";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings,settingsValues } from "@/features/settings/service";
import { loadAlbums } from "@/features/albums/service";
import { loadMediaByIds } from "@/features/media/service";
import { PrivateImage } from "@/features/media/private-image";
import { CollectionEmpty,CollectionPager,CollectionTabs,DataError } from "@/features/shared/collection-ui";
import { StateControl } from "@/features/shared/state-control";
import { changeAlbumState } from "@/features/albums/actions";
export const metadata:Metadata={title:"恋爱相册"};
export default async function AlbumsPage({searchParams}:{searchParams:Promise<{view?:string;cursor?:string;notice?:string}>}){
  await connection();const context=await privateContext();const query=await searchParams;const view=query.view==="trash"?"trash":undefined;
  const [settings,albums]=await Promise.all([loadSettings(context),loadAlbums(context,{view,cursor:query.cursor})]);
  const covers=await loadMediaByIds(context,albums.data.items.flatMap(album=>album.cover_media_id?[album.cover_media_id]:[]));
  return <AppShell authenticated active="/albums" profile={settingsValues(settings.data)}><div className="page-heading"><div><span className="eyebrow">PIECES OF OUR DAYS</span><h1 className="serif">把日常装进相册</h1><p>一张照片，一段视频，都是生活给我们的礼物。</p></div><Link href="/albums/new" className="action-button"><Icon name="plus"/>新建相册</Link></div><div className="collection-toolbar"><CollectionTabs base="/albums" view={view}/><Link href="/photos" className="text-link">查看全部照片与视频 →</Link></div>{query.notice==="removed"&&<p className="form-feedback success" role="status">相册已移除，其中的文件仍会保留。</p>}{albums.error?<DataError message={albums.error}/>:!albums.data.items.length?<CollectionEmpty title={view?"这里还没有已移除的相册":"从第一本相册开始"} description={view?"移除的相册可以在这里恢复。":"为一次旅行、一段时光，留一个特别的位置。"} href={view?"/albums":"/albums/new"} label={view?"返回相册":"创建我们的第一本相册"}/>:<><div className="album-grid">{albums.data.items.map(album=>{const cover=covers.data.find(item=>item.id===album.cover_media_id&&item.mime_type.startsWith("image/"));return <article className="card album-card" key={album.id}>{view?<div className="album-cover album-placeholder"><Icon name="photo"/></div>:<Link href={`/albums/${album.id}`} className="album-cover">{cover?<PrivateImage id={cover.id} alt={album.name}/>:<span className="album-placeholder"><Icon name="photo"/><span>等待装满回忆</span></span>}</Link>}<div className="album-description"><h2 className="serif">{view?album.name:<Link href={`/albums/${album.id}`}>{album.name}</Link>}</h2>{album.description&&<p>{album.description}</p>}{view?<StateControl id={album.id} revision={album.updated_at} deleted action={changeAlbumState} label="相册"/>:<Link className="text-link" href={`/albums/${album.id}`}>打开相册 →</Link>}</div></article>;})}</div><CollectionPager next={albums.data.next} base={view?"/albums?view=trash":"/albums"} current={query.cursor}/></>}</AppShell>;
}
