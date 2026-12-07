import type {Metadata} from "next";
import {MusicListPage} from "@/features/music/pages";
import type {MusicSearch} from "@/features/music/service";
export const metadata:Metadata={title:"我们的音乐"};
export default async function Page(props:{searchParams:Promise<MusicSearch>}){return MusicListPage(props);}
