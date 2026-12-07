import {textField,validRevision,validUuid} from "@/features/shared/forms";
export const THEMES={"minimal-luxury":{label:"奶油咖啡",description:"现在的样子，温暖而安静。"},"warm-rose":{label:"暖调玫瑰",description:"柔和的粉与米白，留一点心动。"},"forest-mist":{label:"雾绿时光",description:"浅绿与暖白，像一场慢慢的散步。"}} as const;
export type Theme=keyof typeof THEMES;
export type AppearanceValues={revision:string;theme:string;partner_a_avatar_media_id:string;partner_b_avatar_media_id:string};
export function validateAppearance(form:FormData){
  const values:AppearanceValues={revision:textField(form,"revision"),theme:textField(form,"theme"),partner_a_avatar_media_id:textField(form,"partner_a_avatar_media_id"),partner_b_avatar_media_id:textField(form,"partner_b_avatar_media_id")};
  const errors:Record<string,string>={};
  if(!validRevision(values.revision))errors.revision="请先保存网站资料，再刷新本页选择头像和主题。";
  if(!Object.hasOwn(THEMES,values.theme))errors.theme="请选择支持的主题。";
  for(const field of ["partner_a_avatar_media_id","partner_b_avatar_media_id"] as const)if(values[field]&&!validUuid(values[field]))errors[field]="请重新选择头像。";
  return {values,errors,valid:Object.keys(errors).length===0};
}
