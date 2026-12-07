import "server-only";
import {musicInput,musicLink,type MusicInput} from "./validation";
type Resolution={url:string;error:null}|{url:null;error:string};
const failed=():Resolution=>({url:null,error:"暂时无法解析这个网易云短链。原输入已保留，请稍后重试，或粘贴歌曲网页版地址。"});
export async function resolveMusicLink(input:MusicInput,signal:AbortSignal,request?:typeof fetch):Promise<Resolution>{
  if(input.kind==="direct"){
    const valid=musicLink(input.url);return valid?{url:valid.url,error:null}:failed();
  }
  let current=musicInput(input.url);const seen=new Set<string>();
  if(current?.kind!=="netease-short")return failed();
  try{
    const deadline=AbortSignal.any([signal,AbortSignal.timeout(8000)]);
    for(let hop=0;hop<3;hop++){
      if(current?.kind!=="netease-short"||seen.has(current.url))return failed();
      seen.add(current.url);
      // Only the exact public short-link host is requested. Never forward cookies,
      // credentials or auth headers, follow redirects automatically, or fetch a body.
      const response=await (request??fetch)(current.url,{method:"GET",redirect:"manual",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:deadline,headers:{Accept:"text/html"}});
      const location=response.headers.get("location");await response.body?.cancel();
      if(![301,302,303,307,308].includes(response.status)||!location||location.length>8192||/[\u0000-\u001f\u007f\\]/.test(location))return failed();
      const target=new URL(location,current.url);
      if(target.protocol!=="https:"||target.username||target.password||target.port)return failed();
      if(target.hostname==="music.163.com"||target.hostname==="y.music.163.com"){
        const resolved=musicInput(target.href);
        if(resolved?.kind!=="direct")return failed();
        // Mobile redirects carry sharing/tracking parameters; only the song ID
        // is needed. A validated canonical link is persisted, never the short URL.
        return {url:resolved.url,error:null};
      }
      if(target.hostname!=="163cn.tv")return failed();
      current=musicInput(target.href);
    }
  }catch{}
  return failed();
}
