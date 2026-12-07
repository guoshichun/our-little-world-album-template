import Link from "next/link";
import {connection} from "next/server";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {Icon} from "@/components/ui/icon";
import {privateContext} from "@/features/shared/private-data";
import {validUuid} from "@/features/shared/forms";
import {CollectionEmpty,CollectionPager,DataError} from "@/features/shared/collection-ui";
import {loadSettings,settingsValues} from "@/features/settings/service";
import {loadMedia,loadMediaByIds} from "@/features/media/service";
import {PrivateImage} from "@/features/media/private-image";
import {ImageViewer} from "@/features/media/image-viewer";
import {loadSongs,loadSong,type MusicSearch} from "./service";
import {musicLink,type SongValues} from "./validation";
import {SongForm,SongLifecycle} from "./song-form";
function listUrl(query:MusicSearch){const params=new URLSearchParams();for(const key of ["view","playlist"] as const)if(query[key])params.set(key,query[key]);return "/music"+(params.size?"?"+params.toString():"");}
function PlatformLink({url}:{url:string|null}){const link=url?musicLink(url):null;return link?<a href={link.url} target="_blank" rel="noopener noreferrer" className="text-link">在 {link.platform} 打开 ↗</a>:<span className="field-hint">还未添加平台链接</span>;}
export async function MusicListPage({searchParams}:{searchParams:Promise<MusicSearch>}){
  await connection();const context=await privateContext(),supplied=await searchParams,query:MusicSearch={};
  for(const key of ["view","playlist","cursor","notice"] as const)if(typeof supplied[key]==="string")query[key]=supplied[key];
  if(query.view!=="trash")delete query.view;
  const [settings,result]=await Promise.all([loadSettings(context),loadSongs(context,query)]),trash=query.view==="trash";
  const covers=await loadMediaByIds(context,trash?[]:result.data.items.flatMap(item=>item.cover_media_id?[item.cover_media_id]:[]));
  return <AppShell authenticated active="/music" profile={settingsValues(settings.data)}>
    <div className="page-heading"><div><span className="eyebrow">SOME SONGS SOUND LIKE US</span><h1 className="serif">把喜欢，听成我们的歌</h1><p>一首歌，和那时想起你的心情。</p></div><Link href="/music/new" className="action-button"><Icon name="plus"/>留下这首歌</Link></div>
    <nav className="collection-tabs" aria-label="音乐筛选">{[["","全部歌曲"],["trash","已移除"]].map(([key,label])=><Link key={key} href={listUrl({view:key,playlist:query.playlist})} className={(query.view??"")===key?"selected":""} aria-current={(query.view??"")===key?"page":undefined}>{label}</Link>)}</nav>
    <form action="/music" method="get" className="adventure-filter">{trash&&<input type="hidden" name="view" value="trash"/>}<div className="field"><label htmlFor="music-filter">按歌单查找</label><input id="music-filter" name="playlist" maxLength={100} defaultValue={query.playlist??""} placeholder="输入完整歌单名"/></div><button type="submit" className="action-button secondary">筛选</button>{query.playlist&&<Link href={listUrl({view:query.view})} className="text-link">清除歌单</Link>}</form>
    {["removed","restored"].includes(query.notice??"")&&<p className="form-feedback success" role="status">{query.notice==="restored"?"歌曲资料已恢复。":"歌曲资料已移入已移除列表。"}</p>}
    {covers.error&&<DataError message={covers.error}/>}
    {result.error?<DataError message={result.error}/>:!result.data.items.length?<CollectionEmpty icon="music" title={trash?"还没有已移除的歌曲":query.playlist?"这个歌单还没有歌曲":"第一首，留给我们"} description="保存一首喜欢的歌，在音乐平台继续听。" href={trash?"/music":"/music/new"} label={trash?"回到列表":"留下第一首歌"}/>:
    <><div className="music-grid">{result.data.items.map(item=>{
      const cover=covers.data.find(photo=>photo.id===item.cover_media_id&&photo.mime_type.startsWith("image/"));
      return <article className="card song-card" key={item.id}>{!trash&&(cover?<Link href={"/music/"+item.id} className="song-cover"><PrivateImage id={cover.id} alt={cover.caption||item.title+"的封面"}/></Link>:<div className="song-cover song-placeholder" aria-hidden="true"><Icon name="music"/></div>)}
        <div className="song-copy">{item.playlist&&<Link href={listUrl({view:query.view,playlist:item.playlist})} className="song-playlist text-link">{item.playlist}</Link>}<h2 className="serif">{trash?item.title:<Link href={"/music/"+item.id}>{item.title}</Link>}</h2><p className="song-artist">{item.artist||"歌手暂未填写"}</p><p className="adventure-excerpt">{item.note.slice(0,160)||"有些心情，一首歌就懂。"}</p><footer>{trash?<SongLifecycle id={item.id} revision={item.updated_at} deleted/>:<><Link href={"/music/"+item.id} className="text-link">读读这首歌 →</Link><PlatformLink url={item.official_url}/></>}</footer></div></article>;
    })}</div><CollectionPager base={listUrl(query)} next={result.data.next} current={query.cursor}/></>}
  </AppShell>;
}
export async function MusicEditorPage({params}:{params?:Promise<{id:string}>}={}){
  await connection();const context=await privateContext(),id=params?(await params).id:null;if(id&&!validUuid(id))notFound();
  const [settings,existing,media]=await Promise.all([loadSettings(context),id?loadSong(context,id):Promise.resolve({data:null,error:null}),loadMedia(context)]);
  if(id&&!existing.data&&!existing.error)notFound();
  const selected=await loadMediaByIds(context,existing.data?.cover_media_id?[existing.data.cover_media_id]:[]);
  const choices=[...media.data.items,...selected.data.filter(item=>!media.data.items.some(other=>other.id===item.id))].map(item=>({id:item.id,caption:item.caption,mime_type:item.mime_type}));
  const item=existing.data,initial:SongValues={id:id??"",revision:item?.updated_at??"",title:item?.title??"",artist:item?.artist??"",official_url:item?.official_url??"",cover_media_id:item?.cover_media_id??"",playlist:item?.playlist??"",note:item?.note??""};
  const error=existing.error||media.error||selected.error;
  return <AppShell authenticated active="/music" profile={settingsValues(settings.data)}><div className="page-heading"><div><span className="eyebrow">A MELODY TO REMEMBER</span><h1 className="serif">{id?"再添一点听歌的心情":"哪首歌，让你想起我们"}</h1><p>留住歌曲资料和分享链接，也留住自己的话。</p></div></div><section className="card editor-card music-editor-card">{error?<DataError message={error}/>:<SongForm initial={initial} choices={choices} nextCursor={media.data.next}/>}</section></AppShell>;
}
export async function MusicReadPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{notice?:string}>}){
  await connection();const context=await privateContext(),{id}=await params;if(!validUuid(id))notFound();
  const [settings,result]=await Promise.all([loadSettings(context),loadSong(context,id)]);if(!result.data&&!result.error)notFound();
  const item=result.data,cover=await loadMediaByIds(context,item?.cover_media_id?[item.cover_media_id]:[]),photo=cover.data.find(value=>value.mime_type.startsWith("image/")),query=await searchParams;
  return <AppShell authenticated active="/music" profile={settingsValues(settings.data)}><div className="writing-back"><Link href="/music" className="text-link">← 回到音乐空间</Link>{item&&<Link href={"/music/"+id+"/edit"} className="text-link">编辑歌曲资料</Link>}</div>
    {query.notice==="saved"&&<p className="form-feedback success" role="status">已保存，这首歌留在我们的歌单里了。</p>}
    {result.error?<DataError message={result.error}/>:item&&<article className="card song-reading"><div className="song-reading-head">{photo&&<div className="song-reading-cover"><ImageViewer id={photo.id} alt={photo.caption||item.title+"的封面"} width={photo.width} height={photo.height} thumbnail/></div>}<div><span className="eyebrow">ON REPEAT, WITH YOU</span><h1 className="serif">{item.title}</h1><p className="song-artist">{item.artist||"歌手暂未填写"}</p>{item.playlist&&<Link className="text-link" href={listUrl({playlist:item.playlist})}>{item.playlist}</Link>}<div className="song-listen"><PlatformLink url={item.official_url}/><p className="field-hint">在音乐平台打开收听。</p></div></div></div>
      {cover.error&&<DataError message={cover.error}/>}<p className="adventure-prose">{item.note||"听到这首歌时的心情，还可以慢慢写。"}</p><footer className="adventure-reading-footer"><Link href={"/music/"+id+"/edit"} className="text-link">补充歌曲资料 →</Link><SongLifecycle id={id} revision={item.updated_at}/></footer></article>}
  </AppShell>;
}
