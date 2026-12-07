"use client";
import Image from "next/image";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";

export function PrivateImage({ id, alt, thumbnail = true, retryable = false, fallback }: { id: string; alt: string; thumbnail?: boolean; retryable?: boolean;fallback?:React.ReactNode }) {
  const [failed,setFailed]=useState(false),[retry,setRetry]=useState(0);
  if(failed&&fallback!==undefined)return <>{fallback}</>;
  if(failed)return <div className="media-fallback"><Icon name="photo"/>{retryable?<button type="button" className="text-button" onClick={()=>{setFailed(false);setRetry(value=>value+1);}}>重新加载图片</button>:<span>图片暂时未能加载</span>}</div>;
  return <Image unoptimized src={`/api/media/${id}/asset?${thumbnail?"variant=thumbnail&":""}retry=${retry}`} width={900} height={900} className="private-image" alt={alt} onError={()=>setFailed(true)}/>;
}
