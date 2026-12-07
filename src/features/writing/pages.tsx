import Link from "next/link";
import {connection} from "next/server";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {Icon} from "@/components/ui/icon";
import {privateContext} from "@/features/shared/private-data";
import {validUuid} from "@/features/shared/forms";
import {loadSettings,settingsValues} from "@/features/settings/service";
import {loadMedia,loadMediaByIds} from "@/features/media/service";
import {PrivateImage} from "@/features/media/private-image";
import {ImageViewer} from "@/features/media/image-viewer";
import {CollectionEmpty,CollectionPager,DataError} from "@/features/shared/collection-ui";
import {StateControl} from "@/features/shared/state-control";
import {todayInTimezone,formatCalendarDate} from "@/lib/dates";
import {loadWritingList,loadWriting,diaryExtras,type WritingSearch} from "./service";
import {changeLetter,changeDiary} from "./actions";
import {WritingForm} from "./writing-form";
import {LetterFavorite} from "./favorite-button";
import {RichText,plainWriting} from "./rich-text";
import type {WritingKind,WritingValues} from "./validation";

const baseFor=(kind:WritingKind)=>kind==="letter"?"/letters":"/diary";
function listBase(base:string,query:WritingSearch){
  const params=new URLSearchParams();
  for(const key of ["view","q","tag","from","to"] as const)if(typeof query[key]==="string"&&query[key])params.set(key,query[key]);
  return base+(params.size?"?"+params.toString():"");
}
function WritingTabs({kind,view}:{kind:WritingKind;view?:string}){
  const base=baseFor(kind),tabs=kind==="letter"?[["","全部信笺"],["drafts","草稿"],["favorites","已收藏"],["trash","已移除"]]:[["","全部日记"],["trash","已移除"]];
  return <nav className="collection-tabs writing-tabs" aria-label="文字筛选">{tabs.map(([key,label])=><Link key={key} href={base+(key?"?view="+key:"")} className={(view??"")===key?"selected":""} aria-current={(view??"")===key?"page":undefined}>{label}</Link>)}</nav>;
}
function DiaryFilters({query}:{query:WritingSearch}){
  return <form method="get" action="/diary" className="writing-filters">
    {query.view==="trash"&&<input type="hidden" name="view" value="trash"/>}
    <div className="field"><label htmlFor="diary-search">找一段文字</label><input id="diary-search" name="q" maxLength={100} defaultValue={query.q??""} placeholder="标题或正文关键词"/></div>
    <div className="field"><label htmlFor="diary-tag">标签</label><input id="diary-tag" name="tag" maxLength={40} defaultValue={query.tag??""} placeholder="完整标签名"/></div>
    <div className="field"><label htmlFor="diary-from">从这一天</label><input id="diary-from" type="date" name="from" min="1900-01-01" max="2100-12-31" defaultValue={query.from??""}/></div>
    <div className="field"><label htmlFor="diary-to">到这一天</label><input id="diary-to" type="date" name="to" min="1900-01-01" max="2100-12-31" defaultValue={query.to??""}/></div>
    <div className="writing-filter-actions"><button type="submit" className="action-button secondary">查找</button><Link href={query.view==="trash"?"/diary?view=trash":"/diary"} className="text-link">清除筛选</Link></div>
  </form>;
}
export async function WritingListPage({kind,searchParams}:{kind:WritingKind;searchParams:Promise<WritingSearch>}){
  await connection();const context=await privateContext();
  const supplied=await searchParams,query:WritingSearch={};
  for(const key of ["view","q","tag","from","to","cursor","notice"] as const)if(typeof supplied[key]==="string")query[key]=supplied[key];
  const allowed=kind==="letter"?["drafts","favorites","trash"]:["trash"];
  if(!allowed.includes(query.view??""))delete query.view;
  const [settings,result]=await Promise.all([loadSettings(context),loadWritingList(context,kind,query)]);
  const ids=result.data.items.map(item=>item.id);
  const extras=await diaryExtras(context,kind==="diary"?ids:[]);
  const covers=await loadMediaByIds(context,kind==="letter"?result.data.items.flatMap(item=>item.cover_media_id?[item.cover_media_id]:[]):[]);
  const isLetter=kind==="letter",base=baseFor(kind),trash=query.view==="trash";
  return <AppShell authenticated active={base} profile={settingsValues(settings.data)}>
    <div className="page-heading"><div><span className="eyebrow">{isLetter?"WORDS ONLY FOR YOU":"SMALL DAYS, SOFTLY KEPT"}</span>
      <h1 className="serif">{isLetter?"有些话，只想写给你":"把平凡的一天，轻轻留住"}</h1>
      <p>{isLetter?"一封信，一些藏在日常里的心意。":"记一件小事，也记下那时的自己。"}</p></div>
      <Link href={base+"/new"} className="action-button"><Icon name="plus"/>{isLetter?"写一封信":"写一页日记"}</Link></div>
    <WritingTabs kind={kind} view={query.view}/>{!isLetter&&<DiaryFilters query={query}/>}
    {query.notice&&["removed","restored"].includes(query.notice)&&<p className="form-feedback success" role="status">{query.notice==="restored"?"文字已恢复。":"文字已移入已移除列表，可随时恢复。"}</p>}
    {(extras.error||covers.error)&&<DataError message={extras.error||covers.error!}/>}
    {result.error?<DataError message={result.error}/>:!result.data.items.length?<CollectionEmpty icon={isLetter?"letter":"diary"}
      title={trash?"这里还没有已移除的文字":isLetter?query.view==="drafts"?"还没有草稿":query.view==="favorites"?"还没有收藏的信":"第一封信，留给心里的人":query.q||query.tag||query.from||query.to?"没有找到符合条件的日记":"从今天，写下第一篇"}
      description={isLetter?"不必等到特别的日子，想说的话现在就可以写。":"可以只写几行，也可以放进喜欢的照片。"}
      href={trash?base:base+"/new"} label={trash?"回到列表":isLetter?"开始写信":"开始记录"}/>:
    <><div className={"writing-grid "+(!isLetter?"diary-grid":"")}>{result.data.items.map(item=>{
      const cover=covers.data.find(photo=>photo.id===item.cover_media_id);
      const tags=extras.data.tags.filter(tag=>tag.diary_id===item.id);
      return <article className="card writing-card" key={item.id}>
        {isLetter&&cover?.mime_type.startsWith("image/")&&!trash&&<Link href={base+"/"+item.id} className="writing-cover"><PrivateImage id={cover.id} alt={cover.caption||"信的封面"}/></Link>}
        <div className="writing-card-copy"><div className="writing-meta"><time dateTime={item.date}>{formatCalendarDate(item.date)}</time>{isLetter&&<span>{item.status==="draft"?"草稿":"珍藏"}{item.is_favorite?" · ♥":""}</span>}</div>
          <h2 className="serif">{trash?item.title:<Link href={base+"/"+item.id}>{item.title}</Link>}</h2>
          <p className="writing-excerpt">{(isLetter?item.body:plainWriting(item.body)).slice(0,180)||"留给以后慢慢写。"}</p>
          {tags.length>0&&<div className="writing-tags">{tags.map(tag=><Link key={tag.id} href={"/diary?tag="+encodeURIComponent(tag.tag)}>{tag.tag}</Link>)}</div>}
          <div className="writing-card-footer">{!trash?<Link href={base+"/"+item.id} className="text-link">{isLetter?"打开信笺":"读这一页"} →</Link>:<StateControl id={item.id} revision={item.updated_at} deleted action={isLetter?changeLetter:changeDiary} label={isLetter?"情书":"日记"}/>}</div>
        </div></article>;
    })}</div><CollectionPager base={listBase(base,query)} next={result.data.next} current={query.cursor}/></>}
  </AppShell>;
}
export async function WritingEditorPage({kind,params}:{kind:WritingKind;params?:Promise<{id:string}>}){
  await connection();const context=await privateContext();const id=params?(await params).id:null;
  if(id&&!validUuid(id))notFound();
  const [settings,existing,media]=await Promise.all([loadSettings(context),id?loadWriting(context,kind,id):Promise.resolve({data:null,error:null}),loadMedia(context)]);
  const extras=await diaryExtras(context,kind==="diary"&&id?[id]:[]);
  if(id&&!existing.data&&!existing.error)notFound();
  const selected=kind==="letter"?(existing.data?.cover_media_id?[existing.data.cover_media_id]:[]):extras.data.links.map(link=>link.media_id);
  const selectedMedia=await loadMediaByIds(context,selected);
  const profile=settingsValues(settings.data),isLetter=kind==="letter";
  const initial:WritingValues={id:id??"",revision:existing.data?.updated_at??"",title:existing.data?.title??"",body:existing.data?.body??"",
    date:existing.data?.date??todayInTimezone(profile.timezone),cover_media_id:existing.data?.cover_media_id??"",status:existing.data?.status??"draft",media_ids:isLetter?"":selected.join(","),tags:extras.data.tags.map(tag=>tag.tag).join("，")};
  const choices=[...media.data.items,...selectedMedia.data.filter(item=>!media.data.items.some(value=>value.id===item.id))].map(item=>({id:item.id,caption:item.caption,mime_type:item.mime_type}));
  const error=existing.error||extras.error||media.error||selectedMedia.error||(existing.data&&!existing.data.canEdit?"这篇日记的排版格式暂不支持编辑，原文仍可以阅读。":null);
  return <AppShell authenticated active={baseFor(kind)} profile={profile}><div className="page-heading"><div><span className="eyebrow">{isLetter?"A LETTER, WITH LOVE":"ONE PAGE OF OUR DAYS"}</span>
    <h1 className="serif">{id?"再添几句心里话":isLetter?"写给最亲近的你":"留一页给今天"}</h1><p>{isLetter?"写到一半也没关系，先存成草稿。":"日常不必盛大，值得被记住就好。"}</p></div></div>
    <section className="card editor-card writing-editor-card">{error?<DataError message={error}/>:<WritingForm kind={kind} initial={initial} choices={choices} nextCursor={media.data.next}/>}</section></AppShell>;
}
export async function WritingReadPage({kind,params,searchParams}:{kind:WritingKind;params:Promise<{id:string}>;searchParams:Promise<{notice?:string}>}){
  await connection();const context=await privateContext();const {id}=await params;if(!validUuid(id))notFound();
  const [settings,result]=await Promise.all([loadSettings(context),loadWriting(context,kind,id)]);
  if(!result.data&&!result.error)notFound();
  const extras=await diaryExtras(context,kind==="diary"?[id]:[]);
  const item=result.data,isLetter=kind==="letter",base=baseFor(kind),query=await searchParams;
  const photos=await loadMediaByIds(context,isLetter?(item?.cover_media_id?[item.cover_media_id]:[]):extras.data.links.map(link=>link.media_id));
  return <AppShell authenticated active={base} profile={settingsValues(settings.data)}>
    <div className="writing-back"><Link href={base} className="text-link">← 回到{isLetter?"情书空间":"日记"}</Link>{item&&item.canEdit&&<Link href={base+"/"+id+"/edit"} className="text-link">编辑{isLetter?"信笺":"这一页"}</Link>}</div>
    {query.notice==="saved"&&<p className="form-feedback success" role="status">{isLetter&&item?.status==="draft"?"草稿已保存。":"已保存，文字和照片都留在这里了。"}</p>}
    {result.error?<DataError message={result.error}/>:item&&<article className={"card writing-reading "+(isLetter?"letter-paper":"")}>
      <div className="writing-reading-head"><span className="eyebrow">{isLetter?"TO YOU, ALWAYS":"A DAY TO REMEMBER"}</span>
        <h1 className="serif">{item.title}</h1><div className="writing-meta"><time dateTime={item.date}>{formatCalendarDate(item.date)}</time>
          {isLetter&&<span>{item.status==="draft"?"草稿 · 共同账号可见":"一封珍藏的信"}</span>}</div></div>
      {(photos.error||extras.error)&&<DataError message={photos.error||extras.error!}/>}
      {isLetter&&photos.data[0]?.mime_type.startsWith("image/")&&<div className="writing-reading-cover"><ImageViewer id={photos.data[0].id} alt={photos.data[0].caption||"信的封面"} width={photos.data[0].width} height={photos.data[0].height}/></div>}
      {isLetter?<div className="writing-prose letter-body"><p>{item.body||"这封信，还留着一些空白。"}</p></div>:<RichText source={item.body}/>}
      {!isLetter&&extras.data.tags.length>0&&<div className="writing-tags">{extras.data.tags.map(tag=><Link key={tag.id} href={"/diary?tag="+encodeURIComponent(tag.tag)}>{tag.tag}</Link>)}</div>}
      {!isLetter&&photos.data.length>0&&<div className="writing-photo-grid">{extras.data.links.map(link=>{const photo=photos.data.find(value=>value.id===link.media_id);return photo?.mime_type.startsWith("image/")?<ImageViewer key={link.id} id={photo.id} alt={photo.caption||"日记里的照片"} width={photo.width} height={photo.height} thumbnail/>:null;})}</div>}
      <footer className="writing-reading-footer">{isLetter?<LetterFavorite id={id} revision={item.updated_at} favorite={item.is_favorite}/>:<span/>}
        <StateControl id={id} revision={item.updated_at} deleted={false} action={isLetter?changeLetter:changeDiary} label={isLetter?"情书":"日记"} description="只移除这篇文字，关联照片仍会保留，可在已移除列表恢复。"/></footer>
    </article>}
  </AppShell>;
}
