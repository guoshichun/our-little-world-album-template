"use client";
import {useActionState} from "react";
import {changeLetter} from "./actions";
import {INITIAL_FORM_STATE} from "@/features/shared/forms";
import {FormFeedback} from "@/features/shared/form-feedback";
export function LetterFavorite({id,revision,favorite}:{id:string;revision:string;favorite:boolean}){
  const [state,action,pending]=useActionState(changeLetter,INITIAL_FORM_STATE);
  return <div><form action={action}><input type="hidden" name="id" value={id}/><input type="hidden" name="revision" value={revision}/><input type="hidden" name="operation" value={favorite?"unfavorite":"favorite"}/>
    <button type="submit" className="text-button" disabled={pending} aria-pressed={favorite}>{pending?"正在保存…":favorite?"♥ 已收藏":"♡ 收藏这封信"}</button></form><FormFeedback state={state}/></div>;
}
