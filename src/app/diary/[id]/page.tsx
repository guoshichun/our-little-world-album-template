import type {Metadata} from "next";
import {WritingReadPage} from "@/features/writing/pages";
export const metadata:Metadata={title:"日记"};
export default async function Page(props:{params:Promise<{id:string}>;searchParams:Promise<{notice?:string}>}){return WritingReadPage({kind:"diary",...props});}
