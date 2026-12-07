import type {Metadata} from "next";
import {WritingListPage} from "@/features/writing/pages";
import type {WritingSearch} from "@/features/writing/service";
export const metadata:Metadata={title:"恋爱日记"};
export default async function Page(props:{searchParams:Promise<WritingSearch>}){return WritingListPage({kind:"diary",...props});}
