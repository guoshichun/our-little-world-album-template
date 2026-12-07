import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { CollectionEmpty, CollectionPager, DataError } from "@/features/shared/collection-ui";
import { privateContext } from "@/features/shared/private-data";
import { loadSettings, settingsValues } from "@/features/settings/service";
import { CONTENT_KINDS, contentHref, type ArchiveSearch } from "./model";
import { browseArchive } from "./service";
import { RestoreButton } from "./restore-button";

export async function ArchivePage({ input, trash = false }: { input: ArchiveSearch; trash?: boolean }) {
  const context = await privateContext();
  const [settings, result] = await Promise.all([loadSettings(context), browseArchive(context, input, trash)]);
  const queryText = typeof input.q === "string" ? input.q : "", kindText = typeof input.kind === "string" ? input.kind : "";
  const base = trash ? "/recycle-bin" : "/search";
  const params = new URLSearchParams();
  if (queryText) params.set("q", queryText);
  if (kindText) params.set("kind", kindText);
  const pageBase = base + (params.size ? "?" + params : "");
  return <AppShell authenticated active={base} profile={settingsValues(settings.data)}>
    <div className="page-heading"><div><span className="eyebrow">{trash ? "ROOM TO RETURN" : "FIND OUR MOMENTS"}</span><h1 className="serif">{trash ? "留一个回来的位置" : "找回心里的那一刻"}</h1><p>{trash ? "移除后的 30 天内可以一键恢复。到期仍保留资料，不会自动清空。" : "在相册、照片、回忆、情书、日记、纪念日、愿望、旅行与音乐中搜索。"}</p></div><Link href={trash ? "/search" : "/recycle-bin"} className="text-link">{trash ? "搜索我们的内容 →" : "查看回收站 →"}</Link></div>
    <form action={base} className="card archive-filters"><label className="field"><span>{trash ? "查找已移除内容" : "关键词"}</span><input name="q" type="search" maxLength={100} defaultValue={queryText} placeholder="标题、内容、日期或标签" required={!trash}/></label><label className="field"><span>内容类型</span><select name="kind" defaultValue={kindText}><option value="">全部类型</option>{Object.entries(CONTENT_KINDS).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select></label><button className="action-button" type="submit">{trash ? "筛选" : "搜索"}</button><Link href={base} className="text-link">清除</Link></form>
    {!trash && <p className="field-hint">按完整关键词匹配，支持中文；百分号和下划线也作为普通文字。仅搜索未移除内容。</p>}
    {trash && <p className="field-hint">恢复记录会保留原附件关系；已单独移除的照片需要另外恢复。导出包含到期记录。</p>}
    {result.error ? <DataError message={result.error}/> : !result.data.items.length ? <CollectionEmpty title={trash ? "这里暂时没有记录" : queryText.trim() ? "还没有找到匹配内容" : "想起什么，就从这里找"} description={trash ? "可以调整筛选，或回到原栏目查看。" : "输入一个关键词，搜索属于你们的片刻。"} icon="diary"/> : <div className="archive-results">{result.data.items.map(row => <article className="card archive-result" key={row.kind + row.id}><div className="archive-result-copy"><span className="eyebrow">{CONTENT_KINDS[row.kind].label}</span><h2 className="serif">{trash ? row.title : <Link href={contentHref(row)}>{row.title}</Link>}</h2><p className="archive-excerpt">{row.excerpt}</p>{trash && <p className="field-hint">移除于 {new Date(row.deleted_at!).toLocaleDateString("zh-CN", { timeZone: "Asia/Shanghai" })}</p>}</div><div>{trash ? <RestoreButton row={row}/> : <Link className="text-link" href={contentHref(row)}>查看内容 →</Link>}</div></article>)}</div>}
    {!result.error && <CollectionPager next={result.data.next} current={typeof input.cursor === "string" ? input.cursor : undefined} base={pageBase}/>}
  </AppShell>;
}
