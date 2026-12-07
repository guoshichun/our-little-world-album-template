import type {Metadata} from "next";
import {AdventureListPage} from "@/features/adventures/pages";
import type {AdventureSearch} from "@/features/adventures/service";
export const metadata:Metadata={title:"愿望记录"};
export default async function Page(props:{searchParams:Promise<AdventureSearch>}){return AdventureListPage({kind:"wish",...props});}
