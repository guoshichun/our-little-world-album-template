import type {Metadata} from "next";
import {AdventureReadPage} from "@/features/adventures/pages";
export const metadata:Metadata={title:"愿望详情"};
export default async function Page(props:{params:Promise<{id:string}>;searchParams:Promise<{notice?:string}>}){return AdventureReadPage({kind:"wish",...props});}
