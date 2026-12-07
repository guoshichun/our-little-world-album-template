import type { Metadata } from "next";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings,settingsValues } from "@/features/settings/service";
import { AlbumForm } from "@/features/albums/album-form";
export const metadata:Metadata={title:"新建相册"};
export default async function NewAlbumPage(){await connection();const context=await privateContext();const settings=await loadSettings(context);return <AppShell authenticated active="/albums" profile={settingsValues(settings.data)}><div className="page-heading"><div><span className="eyebrow">A PLACE FOR MEMORIES</span><h1 className="serif">为回忆留一个位置</h1><p>先给它起个名字，再慢慢装满。</p></div></div><section className="card editor-card narrow-editor"><AlbumForm initial={{id:"",revision:"",name:"",description:""}}/></section></AppShell>;}
