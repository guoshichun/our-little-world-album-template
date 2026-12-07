import type {Metadata} from "next";
import {WritingEditorPage} from "@/features/writing/pages";
export const metadata:Metadata={title:"写一封信"};
export default async function Page(){return WritingEditorPage({kind:"letter"});}
