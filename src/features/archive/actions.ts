"use server";
import { revalidatePath } from "next/cache";
import { privateContext } from "@/features/shared/private-data";
import { textField, validRevision, validUuid, type FormState } from "@/features/shared/forms";
import { CONTENT_KINDS, isContentKind } from "./model";
import { DEMO_SAVE_MESSAGE, demoWriteBlocked } from "@/features/shared/demo-guard";

export async function restoreContent(_state: FormState, form: FormData): Promise<FormState> {
  const { client } = await privateContext();
  const kind = textField(form, "kind"), id = textField(form, "id"), revision = textField(form, "revision");
  if (!isContentKind(kind) || !validUuid(id) || !validRevision(revision)) return { status: "error", message: "记录状态已失效，请刷新核对。" };
  try {
    const deadline = AbortSignal.timeout(15000);
    const result = await client.rpc("restore_private", { p_kind: kind, p_id: id, p_revision: revision }).abortSignal(deadline).retry(false);
    if (demoWriteBlocked(result.error)) return { status: "error", message: DEMO_SAVE_MESSAGE };
    if (result.error?.code === "PT410") return { status: "error", message: "已超过 30 天一键恢复期限，资料仍保留在导出中。" };
    if (result.error?.code === "PT409") return { status: "error", message: "记录已被修改或恢复，请刷新核对。" };
    if (result.error || !result.data || deadline.aborted) return { status: "error", message: "恢复结果尚未确认，请刷新核对后再操作。" };
  } catch { return { status: "error", message: "连接中断，恢复结果尚未确认，请刷新核对。" }; }
  for (const path of ["/", "/search", "/recycle-bin", ...Object.values(CONTENT_KINDS).map(value => value.base)]) revalidatePath(path);
  revalidatePath(CONTENT_KINDS[kind].base + "/" + id);
  return { status: "success", message: "已恢复，可回到原栏目查看。" };
}
