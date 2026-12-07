import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { ReloadButton } from "@/components/ui/reload-button";

export function CollectionEmpty({title,description,href,label,icon="photo"}:{title:string;description:string;href?:string;label?:string;icon?:IconName}){
  return <section className="card collection-empty"><span className="card-icon"><Icon name={icon}/></span><h2 className="serif">{title}</h2><p>{description}</p>{href&&<Link className="text-link" href={href}>{label} →</Link>}</section>;
}
export function DataError({message}:{message:string}){return <div className="data-error" role="alert"><p>{message}</p><ReloadButton/></div>;}
export function CollectionPager({next,base,current}:{next:string|null;base:string;current?:string}){
  return next||current?<nav className="collection-pager" aria-label="列表分页">{current?<Link className="text-link" href={base}>回到第一页</Link>:<span/>}{next&&<Link className="action-button secondary" href={`${base}${base.includes("?")?"&":"?"}cursor=${encodeURIComponent(next)}`}>下一页 →</Link>}</nav>:null;
}
export function CollectionTabs({base,view,media=false}:{base:string;view?:string;media?:boolean}){
  return <nav className="collection-tabs" aria-label="列表筛选"><Link href={base} className={!view?"selected":""} aria-current={!view?"page":undefined}>{media?"全部照片和视频":"全部记录"}</Link>{media&&<Link href={`${base}?view=favorites`} className={view==="favorites"?"selected":""} aria-current={view==="favorites"?"page":undefined}>已收藏</Link>}<Link href={`${base}?view=trash`} className={view==="trash"?"selected":""} aria-current={view==="trash"?"page":undefined}>已移除</Link></nav>;
}
