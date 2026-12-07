"use client";
import Link from "next/link";
import { useActionState } from "react";
import { saveAlbum } from "./actions";
import { INITIAL_FORM_STATE } from "@/features/shared/forms";
import { FieldError,FormFeedback } from "@/features/shared/form-feedback";

export function AlbumForm({initial}:{initial:{id:string;revision:string;name:string;description:string}}){
  const [state,action,pending]=useActionState(saveAlbum,INITIAL_FORM_STATE);
  const value=(name:keyof typeof initial)=>state.values?.[name]??initial[name];
  return <form action={action} className="editor-form"><fieldset disabled={pending}><input type="hidden" name="id" value={value("id")}/><input type="hidden" name="revision" value={value("revision")}/><div className="field"><label htmlFor="name">相册名称</label><input id="name" name="name" maxLength={120} required defaultValue={value("name")} aria-invalid={!!state.errors?.name}/><FieldError state={state} name="name"/></div><div className="field"><label htmlFor="description">关于这个相册</label><textarea id="description" name="description" rows={4} maxLength={10000} defaultValue={value("description")}/><FieldError state={state} name="description"/></div><FormFeedback state={state} reveal/><div className="form-footer"><Link href="/albums" className="text-link">返回相册</Link><button className="action-button" type="submit">{pending?"正在保存…":initial.id?"保存修改":"创建相册"}</button></div></fieldset></form>;
}
