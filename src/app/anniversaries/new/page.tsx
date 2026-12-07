import type { Metadata } from "next";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings, settingsValues } from "@/features/settings/service";
import { AnniversaryForm } from "@/features/anniversaries/anniversary-form";
import { EMPTY_ANNIVERSARY } from "@/features/anniversaries/validation";

export const metadata: Metadata = { title: "添加纪念日" };

export default async function NewAnniversaryPage() {
  await connection();
  const context = await privateContext();
  const settings = await loadSettings(context);
  return <AppShell authenticated active="/anniversaries" profile={settingsValues(settings.data)}>
    <div className="page-heading"><div><span className="eyebrow">A DATE FOR US</span><h1 className="serif">珍藏一个特别的日子</h1><p>让日历上的一个日期，有属于你们的意义。</p></div></div>
    <section className="card editor-card narrow-editor"><AnniversaryForm initial={{ ...EMPTY_ANNIVERSARY }}/></section>
  </AppShell>;
}
