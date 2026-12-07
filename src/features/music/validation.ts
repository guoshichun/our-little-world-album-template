import {textField,validRevision,validUuid} from "@/features/shared/forms";
export const MUSIC_PLATFORMS:Record<string,string>={"open.spotify.com":"Spotify","music.apple.com":"Apple Music","music.163.com":"网易云音乐","y.qq.com":"QQ 音乐","www.youtube.com":"YouTube","youtu.be":"YouTube"};
export function musicLink(value:string){
  if(!value||value.length>2048||/[\s\u0000-\u001f\u007f\\]/.test(value))return null;
  try{
    const url=new URL(value);
    if(url.protocol!=="https:"||url.username||url.password||url.port||url.href.length>2048||!Object.hasOwn(MUSIC_PLATFORMS,url.hostname)||url.pathname==="/"&&!url.hash)return null;
    return {url:url.href,platform:MUSIC_PLATFORMS[url.hostname]};
  }catch{return null;}
}
export type MusicInput={kind:"direct"|"netease-short";url:string;platform:string};
export function musicInput(value:string):MusicInput|null{
  if(!value||value.length>4096||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value))return null;
  const found=value.match(/https?:\/\/[^\s<>"'“”‘’《》()（）]+/gi)??[];
  if(found.length!==1)return null;
  const candidate=found[0].replace(/[。，、,.;；!?！？]+$/u,"");
  const direct=musicLink(candidate);if(direct)return {kind:"direct",...direct};
  try{
    const url=new URL(candidate);
    if(url.protocol!=="https:"||url.username||url.password||url.port||/[\\]/.test(candidate))return null;
    if(url.hostname==="y.music.163.com"&&/^\/m\/song\/?$/.test(url.pathname)){
      const ids=url.searchParams.getAll("id");if(ids.length!==1||!/^\d{1,20}$/.test(ids[0])||/^0+$/.test(ids[0]))return null;
      return {kind:"direct",url:"https://music.163.com/#/song?id="+ids[0],platform:"网易云音乐"};
    }
    if(url.hostname==="163cn.tv"&&/^\/[A-Za-z0-9]{1,64}$/.test(url.pathname))return {kind:"netease-short",url:url.origin+url.pathname,platform:"网易云音乐"};
  }catch{}
  return null;
}
export type SongValues={id:string;revision:string;title:string;artist:string;official_url:string;cover_media_id:string;playlist:string;note:string};
export function validateSong(form:FormData){
  const values:SongValues={id:textField(form,"id"),revision:textField(form,"revision"),title:textField(form,"title"),artist:textField(form,"artist"),official_url:textField(form,"official_url"),cover_media_id:textField(form,"cover_media_id"),playlist:textField(form,"playlist"),note:textField(form,"note")};
  const errors:Record<string,string>={};
  if(!values.title||values.title.length>200)errors.title="请输入 1–200 个字的歌名。";
  if(values.artist.length>200)errors.artist="歌手最多 200 个字。";
  if(values.playlist.length>100)errors.playlist="歌单名称最多 100 个字。";
  if(values.note.length>4000)errors.note="想记住的话最多 4000 个字。";
  if(values.cover_media_id&&!validUuid(values.cover_media_id))errors.cover_media_id="请重新选择封面。";
  if(values.id?(!validUuid(values.id)||!validRevision(values.revision)):!!values.revision)errors.id="记录状态失效，请刷新后重试。";
  const link=values.official_url?musicInput(values.official_url):null;
  if(values.official_url&&!link)errors.official_url="请粘贴一条受支持平台的 HTTPS 链接或完整分享文案，不要混入多条链接。";
  return {values,link,errors,valid:Object.keys(errors).length===0};
}
