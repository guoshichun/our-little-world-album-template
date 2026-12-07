import type {Media,TripPhoto} from "@/types/database";
export function groupTripPhotos(links:TripPhoto[],photos:Media[]){
  const byId=new Map(photos.filter(photo=>photo.mime_type.startsWith("image/")).map(photo=>[photo.id,photo]));
  const days=new Map<string,Media[]>();
  for(const link of [...links].sort((a,b)=>a.sort_order-b.sort_order||a.id.localeCompare(b.id))){
    const photo=byId.get(link.media_id);if(!photo)continue;
    const key=photo.taken_on??"";days.set(key,[...(days.get(key)??[]),photo]);
  }
  return [...days].sort(([a],[b])=>a===""?1:b===""?-1:a.localeCompare(b)).map(([date,items])=>({date:date||null,items}));
}
