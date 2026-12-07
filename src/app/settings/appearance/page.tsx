import type {Metadata} from "next";
import Link from "next/link";
import {connection} from "next/server";
import {AppShell} from "@/components/layout/app-shell";
import {privateContext} from "@/features/shared/private-data";
import {DataError} from "@/features/shared/collection-ui";
import {loadSettings,settingsValues} from "@/features/settings/service";
import {loadMedia,loadMediaByIds} from "@/features/media/service";
import {AppearanceForm} from "@/features/settings/appearance-form";
export const metadata:Metadata={title:"头像与主题"};
export default async function AppearancePage(props:{searchParams?:Promise<{notice?:string}>}){
  await connection();const context=await privateContext(),[settings,media]=await Promise.all([loadSettings(context),loadMedia(context)]);
  const {searchParams}=props??{};
  const profile=settingsValues(settings.data),selected=await loadMediaByIds(context,[profile.partner_a_avatar_media_id,profile.partner_b_avatar_media_id].filter((id):id is string=>!!id));
  const error=settings.error||media.error||selected.error,query=searchParams?await searchParams:{};
  const choices=[...media.data.items,...selected.data.filter(item=>!media.data.items.some(other=>other.id===item.id))].map(item=>({id:item.id,caption:item.caption,mime_type:item.mime_type}));
  const initial={revision:profile.revision,theme:profile.theme,partner_a_avatar_media_id:profile.partner_a_avatar_media_id??"",partner_b_avatar_media_id:profile.partner_b_avatar_media_id??""};
  return <AppShell authenticated active="/settings" profile={profile}><div className="page-heading"><div><span className="eyebrow">A LITTLE MORE LIKE US</span><h1 className="serif">让这里，带一点我们的样子</h1><p>挑两张喜欢的照片，再选一种喜欢的颜色。</p></div><Link href="/settings" className="text-link">回到网站资料</Link></div>
    {query.notice==="saved"&&<p className="form-feedback success" role="status">头像与主题已保存，其他页面也会一起更新。</p>}
    <section className="card editor-card appearance-editor-card">{error?<DataError message={error}/>:!profile.revision?<p className="field-hint">请先在<Link href="/settings" className="text-link">网站资料</Link>保存两个人的信息，再选择头像与主题。</p>:<AppearanceForm key={profile.revision} initial={initial} choices={choices} nextCursor={media.data.next}/>}</section>
  </AppShell>;
}
