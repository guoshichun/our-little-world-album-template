import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { ReloadButton } from "@/components/ui/reload-button";
import { privateContext } from "@/features/shared/private-data";
import { validUuid } from "@/features/shared/forms";
import { loadSettings, settingsValues } from "@/features/settings/service";
import { loadAnniversary } from "@/features/anniversaries/service";
import { AnniversaryForm } from "@/features/anniversaries/anniversary-form";

export const metadata: Metadata = { title: "编辑纪念日" };

export default async function EditAnniversaryPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const context = await privateContext();
  const { id } = await params;
  if (!validUuid(id)) notFound();
  const [settings, result] = await Promise.all([loadSettings(context), loadAnniversary(context, id)]);
  if (!result.error && !result.data) notFound();
  const entry = result.data;
  return <AppShell authenticated active="/anniversaries" profile={settingsValues(settings.data)}>
    <div className="page-heading"><div><span className="eyebrow">OUR LITTLE DETAILS</span><h1 className="serif">再添一点回忆</h1><p>修改这一天的名字、日期或想记住的话。</p></div></div>
    <section className="card editor-card narrow-editor">{entry ? <AnniversaryForm initial={{ id: entry.id, revision: entry.updated_at, title: entry.title, event_date: entry.event_date, repeat_rule: entry.repeat_rule, kind: entry.kind, note: entry.note }}/>
      : <div className="data-error" role="alert"><p>{result.error}</p><ReloadButton/></div>}</section>
  </AppShell>;
}
