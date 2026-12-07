import type { Metadata } from "next";
import { connection } from "next/server";
import { ArchivePage } from "@/features/archive/pages";
import type { ArchiveSearch } from "@/features/archive/model";
export const metadata: Metadata = { title: "回收站" };
export default async function Page({ searchParams }: { searchParams: Promise<ArchiveSearch> }) {
  await connection();
  return <ArchivePage input={await searchParams} trash/>;
}
