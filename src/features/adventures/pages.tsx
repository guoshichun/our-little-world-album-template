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
import {formatCalendarDate,todayInTimezone} from "@/lib/dates";
import type {Trip,Wish} from "@/types/database";
import {loadWishes,loadTrips,loadAdventure,tripPhotos,type AdventureSearch} from "./service";
import {WISH_STATUSES,type AdventureKind,type AdventureValues} from "./validation";
import {groupTripPhotos} from "./timeline";
import {AdventureForm} from "./adventure-form";
import {AdventureLifecycle} from "./lifecycle";

const baseFor=(kind:AdventureKind)=>kind==="wish"?"/wishes":"/trips";
function listUrl(base:string,query:AdventureSearch){
  const params=new URLSearchParams();
  for(const key of ["view","category"] as const)if(query[key])params.set(key,query[key]);
  return base+(params.size?"?"+params.toString():"");
}
function Tabs({kind,query}:{kind:AdventureKind;query:AdventureSearch}){
  const tabs=kind==="wish"?[["","全部愿望"],...Object.entries(WISH_STATUSES),["trash","已移除"]]:[["","全部旅程"],["trash","已移除"]];
  return <nav className="collection-tabs adventure-tabs" aria-label={kind==="wish"?"愿望筛选":"旅程筛选"}>{tabs.map(([key,label])=><Link key={key} href={listUrl(baseFor(kind),{view:key,category:kind==="wish"?query.category:undefined})} className={(query.view??"")===key?"selected":""} aria-current={(query.view??"")===key?"page":undefined}>{label}</Link>)}</nav>;
}
function Status({item}:{item:Wish}){
  return <span className={"wish-status "+item.status}>{WISH_STATUSES[item.status]}{item.completed_on?" · "+formatCalendarDate(item.completed_on):""}</span>;
}
function Period({trip}:{trip:Trip}){
  return <span><time dateTime={trip.started_on}>{formatCalendarDate(trip.started_on)}</time>{trip.ended_on?<> — <time dateTime={trip.ended_on}>{formatCalendarDate(trip.ended_on)}</time></>:" · 结束日期未定"}</span>;
}
export async function AdventureListPage({kind,searchParams}:{kind:AdventureKind;searchParams:Promise<AdventureSearch>}){
  await connection();const context=await privateContext(),supplied=await searchParams,query:AdventureSearch={};
  for(const key of ["view","category","cursor","notice"] as const)if(typeof supplied[key]==="string")query[key]=supplied[key];
  const wish=kind==="wish",base=baseFor(kind),allowed=wish?[...Object.keys(WISH_STATUSES),"trash"]:["trash"];
  if(!allowed.includes(query.view??""))delete query.view;if(!wish)delete query.category;
  const [settings,wishes,trips]=await Promise.all([loadSettings(context),wish?loadWishes(context,query):Promise.resolve(null),!wish?loadTrips(context,query):Promise.resolve(null)]);
  const result=wish?wishes!:trips!,trash=query.view==="trash";
  const links=await tripPhotos(context,trash?[]:trips?.data.items.map(item=>item.id)??[],true);
  const covers=await loadMediaByIds(context,links.data.map(link=>link.media_id));
  return <AppShell authenticated active={base} profile={settingsValues(settings.data)}>
    <div className="page-heading"><div><span className="eyebrow">{wish?"LITTLE PLANS, TOGETHER":"SOMEWHERE, WITH YOU"}</span><h1 className="serif">{wish?"未来，想和你一起":"把远方，也过成我们的日常"}</h1><p>{wish?"从一件小事开始，让期待慢慢成为回忆。":"记下出发的日子，也留住沿途的光。"}</p></div>
      <Link className="action-button" href={base+"/new"}><Icon name="plus"/>{wish?"写下愿望":"记一段旅程"}</Link></div>
    <Tabs kind={kind} query={query}/>
    {wish&&<form method="get" action={base} className="adventure-filter">{query.view&&<input type="hidden" name="view" value={query.view}/>}<div className="field"><label htmlFor="wish-filter-category">按分类查找</label><input id="wish-filter-category" name="category" defaultValue={query.category??""} maxLength={80} placeholder="输入完整分类名"/></div><button type="submit" className="action-button secondary">筛选</button>{query.category&&<Link href={listUrl(base,{view:query.view})} className="text-link">清除分类</Link>}</form>}
    {["removed","restored"].includes(query.notice??"")&&<p className="form-feedback success" role="status">{query.notice==="restored"?"记录已恢复。":"记录已移入已移除列表，可以随时恢复。"}</p>}
    {(links.error||covers.error)&&<DataError message={links.error||covers.error!}/>}
    {result.error?<DataError message={result.error}/>:!result.data.items.length?<CollectionEmpty icon={wish?"wish":"trip"} title={trash?"这里还没有已移除的记录":query.category||query.view?"没有符合条件的愿望":wish?"第一个愿望，可以很小":"第一段旅程，从这里出发"} description={wish?"一起吃顿饭，或一起去看看远方。":"不必去很远，身边的风景也值得记录。"} href={trash?base:base+"/new"} label={trash?"回到列表":wish?"写下一个愿望":"记下第一段旅程"}/>:
      <><div className={wish?"wish-grid":"trip-grid"}>
        {wishes?.data.items.map(item=><article key={item.id} className="card wish-card"><div className="adventure-meta"><Status item={item}/>{item.category&&<Link className="text-link" href={listUrl(base,{view:query.view,category:item.category})}>{item.category}</Link>}</div><h2 className="serif">{trash?item.title:<Link href={base+"/"+item.id}>{item.title}</Link>}</h2><p className="adventure-excerpt">{item.description.slice(0,200)||"留给我们慢慢实现。"}</p><div className="adventure-card-footer">{trash?<AdventureLifecycle kind="wish" id={item.id} revision={item.updated_at} deleted/>:<Link className="text-link" href={base+"/"+item.id}>看看这个愿望 →</Link>}</div></article>)}
        {trips?.data.items.map(item=>{
          const coverId=links.data.find(link=>link.trip_id===item.id)?.media_id,cover=covers.data.find(photo=>photo.id===coverId&&photo.mime_type.startsWith("image/"));
          return <article key={item.id} className="card trip-card">{!trash&&(cover?<Link href={base+"/"+item.id} className="trip-cover"><PrivateImage id={cover.id} alt={cover.caption||item.title}/></Link>:<div className="trip-cover trip-placeholder" aria-hidden="true"><Icon name="trip"/></div>)}
            <div className="trip-card-copy"><p className="adventure-meta"><Period trip={item}/></p><h2 className="serif">{trash?item.title:<Link href={base+"/"+item.id}>{item.title}</Link>}</h2><p className="trip-destination"><Icon name="trip"/>{item.destination}</p><p className="adventure-excerpt">{item.description.slice(0,160)||"这一程，有你同行。"}</p><div className="adventure-card-footer">{trash?<AdventureLifecycle kind="trip" id={item.id} revision={item.updated_at} deleted/>:<Link className="text-link" href={base+"/"+item.id}>打开这段旅程 →</Link>}</div></div></article>;
        })}
      </div><CollectionPager base={listUrl(base,query)} next={result.data.next} current={query.cursor}/></>}
  </AppShell>;
}
export async function AdventureEditorPage({kind,params}:{kind:AdventureKind;params?:Promise<{id:string}>}){
  await connection();const context=await privateContext(),id=params?(await params).id:null;
  if(id&&!validUuid(id))notFound();
  const [settings,existing,media,links]=await Promise.all([loadSettings(context),id?loadAdventure(context,kind,id):Promise.resolve({data:null,error:null}),kind==="trip"?loadMedia(context):Promise.resolve({data:{items:[],next:null},error:null}),tripPhotos(context,kind==="trip"&&id?[id]:[])]);
  if(id&&!existing.data&&!existing.error)notFound();
  const selected=links.data.map(link=>link.media_id),selectedMedia=await loadMediaByIds(context,selected),profile=settingsValues(settings.data),today=todayInTimezone(profile.timezone);
  const wish=kind==="wish"?existing.data as Wish|null:null,trip=kind==="trip"?existing.data as Trip|null:null;
  const initial:AdventureValues={id:id??"",revision:existing.data?.updated_at??"",title:existing.data?.title??"",description:existing.data?.description??"",category:wish?.category??"",status:wish?.status??"planned",completed_on:wish?.completed_on??"",destination:trip?.destination??"",started_on:trip?.started_on??today,ended_on:trip?.ended_on??"",media_ids:selected.join(",")};
  const choices=[...media.data.items,...selectedMedia.data.filter(item=>!media.data.items.some(value=>value.id===item.id))].map(item=>({id:item.id,caption:item.caption,mime_type:item.mime_type}));
  const error=existing.error||media.error||links.error||selectedMedia.error;
  return <AppShell authenticated active={baseFor(kind)} profile={profile}><div className="page-heading"><div><span className="eyebrow">{kind==="wish"?"ONE MORE LITTLE DREAM":"A JOURNEY TO KEEP"}</span><h1 className="serif">{id?"再添一些细节":kind==="wish"?"把期待，写进未来":"记下这一程的风景"}</h1><p>{kind==="wish"?"每一步靠近，都值得被记住。":"照片来自私人图库，记忆由我们慢慢整理。"}</p></div></div>
    <section className="card editor-card adventure-editor-card">{error?<DataError message={error}/>:<AdventureForm kind={kind} initial={initial} today={today} choices={choices} nextCursor={media.data.next}/>}</section></AppShell>;
}
export async function AdventureReadPage({kind,params,searchParams}:{kind:AdventureKind;params:Promise<{id:string}>;searchParams:Promise<{notice?:string}>}){
  await connection();const context=await privateContext(),{id}=await params;if(!validUuid(id))notFound();
  const [settings,result,links]=await Promise.all([loadSettings(context),loadAdventure(context,kind,id),tripPhotos(context,kind==="trip"?[id]:[])]);
  if(!result.data&&!result.error)notFound();
  const photos=await loadMediaByIds(context,links.data.map(link=>link.media_id)),query=await searchParams,base=baseFor(kind),item=result.data;
  const wish=kind==="wish"?item as Wish|null:null,trip=kind==="trip"?item as Trip|null:null,groups=groupTripPhotos(links.data,photos.data);
  const unavailable=links.data.filter(link=>!photos.data.some(photo=>photo.id===link.media_id&&photo.mime_type.startsWith("image/"))).length;
  return <AppShell authenticated active={base} profile={settingsValues(settings.data)}><div className="writing-back"><Link className="text-link" href={base}>← 回到{kind==="wish"?"愿望清单":"旅行记录"}</Link>{item&&<Link className="text-link" href={base+"/"+id+"/edit"}>编辑{kind==="wish"?"愿望":"旅程"}</Link>}</div>
    {query.notice==="saved"&&<p className="form-feedback success" role="status">已保存，{kind==="wish"?"这个愿望已留在我们的清单里。":"这段旅程已留在我们的记录里。"}</p>}
    {result.error?<DataError message={result.error}/>:item&&<article className="card adventure-reading"><span className="eyebrow">{wish?"OUR LITTLE WISH":"THE ROAD WE SHARED"}</span><h1 className="serif">{item.title}</h1>
      {wish&&<div className="adventure-meta"><Status item={wish}/>{wish.category&&<Link href={listUrl(base,{category:wish.category})} className="text-link">{wish.category}</Link>}</div>}
      {trip&&<><p className="trip-destination"><Icon name="trip"/>{trip.destination}</p><p className="adventure-meta"><Period trip={trip}/></p></>}
      <p className="adventure-prose">{item.description||(wish?"留给我们慢慢实现。":"沿途的故事，还可以慢慢补上。")}</p>
      {(links.error||photos.error)&&<DataError message={links.error||photos.error!}/>}
      {trip&&!links.error&&!photos.error&&<section className="trip-timeline" aria-label="旅程照片时间轴"><h2 className="serif">沿途的片刻</h2><p className="field-hint">按照片的拍摄日期排列；没有日期的照片单独保留。</p>
        {unavailable>0&&<p className="field-hint">有 {unavailable} 张关联照片当前不可用。原关联仍保留，可到私人图库核对或编辑旅程。</p>}
        {!groups.length&&!unavailable&&<p className="field-hint">这段旅程还没有照片，编辑旅程即可添加。</p>}
        {groups.map(group=><section className="trip-day" key={group.date??"undated"}><h3>{group.date?<time dateTime={group.date}>{formatCalendarDate(group.date)}</time>:"还未填写拍摄日期"}</h3><div className="writing-photo-grid">{group.items.map(photo=><figure key={photo.id}><ImageViewer id={photo.id} alt={photo.caption||"旅途中的照片"} width={photo.width} height={photo.height} thumbnail/><figcaption><Link href={"/photos/"+photo.id} className="text-link">{photo.caption||"查看照片资料"}</Link></figcaption></figure>)}</div></section>)}
      </section>}
      <footer className="adventure-reading-footer"><Link href={base+"/"+id+"/edit"} className="text-link">{wish?"更新愿望状态与细节":"补充旅程与照片"} →</Link><AdventureLifecycle kind={kind} id={id} revision={item.updated_at}/></footer>
    </article>}
  </AppShell>;
}
