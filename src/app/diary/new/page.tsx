import type {Metadata} from "next";
import {WritingEditorPage} from "@/features/writing/pages";
export const metadata:Metadata={title:"写一页日记"};
export default async function Page(){return WritingEditorPage({kind:"diary"});}
