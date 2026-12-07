import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { privateContext } from "@/features/shared/private-data";
import { validUuid } from "@/features/shared/forms";
import { loadSettings,settingsValues } from "@/features/settings/service";
import { loadAlbum } from "@/features/albums/service";
import { AlbumForm } from "@/features/albums/album-form";
import { DataError } from "@/features/shared/collection-ui";
export const metadata:Metadata={title:"编辑相册"};
export default async function EditAlbumPage({params}:{params:Promise<{id:string}>}){await connection();const context=await privateContext();const {id}=await params;if(!validUuid(id))notFound();const [settings,result]=await Promise.all([loadSettings(context),loadAlbum(context,id)]);if(!result.error&&!result.data)notFound();return <AppShell authenticated active="/albums" profile={settingsValues(settings.data)}><div className="page-heading"><div><span className="eyebrow">LITTLE DETAILS</span><h1 className="serif">给相册添一点心意</h1><p>修改名字和说明，照片会继续留在原处。</p></div></div><section className="card editor-card narrow-editor">{result.data?<AlbumForm initial={{id,revision:result.data.updated_at,name:result.data.name,description:result.data.description}}/>:<DataError message={result.error!}/>}</section></AppShell>;}
