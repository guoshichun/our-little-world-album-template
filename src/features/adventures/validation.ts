import {parseCalendarDate} from "@/lib/dates";
import {textField,validUuid,validRevision} from "@/features/shared/forms";

export type AdventureKind="wish"|"trip";
export const WISH_STATUSES={planned:"待实现",in_progress:"进行中",completed:"已实现"} as const;
export type WishStatus=keyof typeof WISH_STATUSES;
export type AdventureValues={id:string;revision:string;title:string;description:string;category:string;status:string;completed_on:string;destination:string;started_on:string;ended_on:string;media_ids:string};
export function validateAdventure(form:FormData,kind:AdventureKind){
  const values:AdventureValues={id:textField(form,"id"),revision:textField(form,"revision"),title:textField(form,"title"),description:textField(form,"description"),category:textField(form,"category"),status:textField(form,"status")||"planned",completed_on:textField(form,"completed_on"),destination:textField(form,"destination"),started_on:textField(form,"started_on"),ended_on:textField(form,"ended_on"),media_ids:form.getAll("media_ids").filter((value):value is string=>typeof value==="string").join(",")};
  const ids=values.media_ids?values.media_ids.split(","):[],errors:Record<string,string>={};
  if(!values.title||values.title.length>200)errors.title="请输入 1–200 个字的标题。";
  if(values.id?(!validUuid(values.id)||!validRevision(values.revision)):!!values.revision)errors.id="记录状态失效，请刷新后再编辑。";
  if(values.description.length>(kind==="wish"?10000:20000))errors.description=kind==="wish"?"心愿说明最多 10000 个字。":"旅程文字最多 20000 个字。";
  if(kind==="wish"){
    if(!Object.hasOwn(WISH_STATUSES,values.status))errors.status="请选择有效的愿望状态。";
    if(values.category.length>80)errors.category="分类最多 80 个字。";
    if(values.status==="completed"?!parseCalendarDate(values.completed_on):!!values.completed_on)errors.completed_on="已实现时请选择有效日期；其他状态不填写完成日期。";
  }else{
    if(!values.destination||values.destination.length>300)errors.destination="请输入 1–300 个字的目的地。";
    if(!parseCalendarDate(values.started_on))errors.started_on="请选择有效的出发日期（1900–2100 年）。";
    if(values.ended_on&&(!parseCalendarDate(values.ended_on)||values.ended_on<values.started_on))errors.ended_on="结束日期应有效，且不早于出发日期。";
    if(ids.length>24||new Set(ids).size!==ids.length||ids.some(id=>!validUuid(id)))errors.media_ids="最多选择 24 张不重复的照片。";
  }
  return {values,ids,errors,valid:Object.keys(errors).length===0};
}
