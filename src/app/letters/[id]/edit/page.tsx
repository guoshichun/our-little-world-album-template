import type {Metadata} from "next";
import {WritingEditorPage} from "@/features/writing/pages";
export const metadata:Metadata={title:"编辑情书"};
export default async function Page(props:{params:Promise<{id:string}>}){return WritingEditorPage({kind:"letter",...props});}
