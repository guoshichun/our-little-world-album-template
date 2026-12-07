"use client";
import {StateControl} from "@/features/shared/state-control";
import {changeWish,changeTrip} from "./actions";
import {submitAdventure} from "./submit";
import type {AdventureKind} from "./validation";
export function AdventureLifecycle({kind,id,revision,deleted=false}:{kind:AdventureKind;id:string;revision:string;deleted?:boolean}){
  return <StateControl id={id} revision={revision} deleted={deleted} label={kind==="wish"?"愿望":"旅行"}
    description={kind==="wish"?"只移除这个愿望，之后可在已移除列表恢复。":"只移除这段旅程，原照片和关联仍会保留，之后可以恢复。"}
    action={(state,form)=>submitAdventure(kind==="wish"?changeWish:changeTrip,state,form)}/>;
}
