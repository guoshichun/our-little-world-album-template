import type {Metadata} from "next";
import {AdventureEditorPage} from "@/features/adventures/pages";
export const metadata:Metadata={title:"愿望编辑"};
export default async function Page(props:{params:Promise<{id:string}>}){return AdventureEditorPage({kind:"wish",...props});}
