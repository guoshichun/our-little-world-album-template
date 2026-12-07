import type {Metadata} from "next";
import {MusicEditorPage} from "@/features/music/pages";
export const metadata:Metadata={title:"我们的音乐"};
export default async function Page(props:{params:Promise<{id:string}>}){return MusicEditorPage(props);}
