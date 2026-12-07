import type {Metadata} from "next";
import {WritingListPage} from "@/features/writing/pages";
import type {WritingSearch} from "@/features/writing/service";
export const metadata:Metadata={title:"情书空间"};
export default async function Page(props:{searchParams:Promise<WritingSearch>}){return WritingListPage({kind:"letter",...props});}
