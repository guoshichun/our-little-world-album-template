"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { privateContext } from "@/features/shared/private-data";
import { textField, validUuid, validRevision, type FormState } from "@/features/shared/forms";
import { validateMemory } from "./validation";
import { DEMO_SAVE_MESSAGE, demoWriteBlocked } from "@/features/shared/demo-guard";

export async function saveMemory(_state: FormState, form: FormData): Promise<FormState> {
  const { client } = await privateContext();
  const { values, ids, errors, valid } = validateMemory(form);
  if (!valid) return { status: "error", message: "请检查表单中标出的内容。", values, errors };
  const deadline = AbortSignal.timeout(15_000);
  try {
    const { data, error } = await client.rpc("save_memory", { p_id: values.id || null, p_revision: values.revision || null, p_title: values.title, p_description: values.description, p_happened_on: values.happened_on, p_media_ids: ids })
      .abortSignal(deadline).retry(false);
    if (demoWriteBlocked(error)) return { status: "error", message: DEMO_SAVE_MESSAGE, values };
    if (error?.code === "PGRST202" || error?.code === "42883") return { status: "error", message: "时间轴保存服务尚未准备好，请先完成第四阶段数据库更新。", values };
    if (error?.code === "PT409" || error?.code === "40001") return { status: "error", message: "这条回忆已被修改或移除，请刷新后重试。", values };
    if (deadline.aborted) return { status: "error", message: "等待保存结果超时，尚未确认是否保存。请先刷新时间轴核对，避免重复提交。", values };
    if (error || !data) return { status: "error", message: "回忆尚未确认保存，请刷新核对后重试。", values };
  } catch { return { status: "error", message: deadline.aborted ? "等待保存结果超时，尚未确认是否保存。请先刷新时间轴核对，避免重复提交。" : "连接中断，请刷新核对后重试。", values }; }
  revalidatePath("/memories"); revalidatePath("/");
  redirect("/memories?notice=saved");
}

export async function changeMemoryState(_state: FormState, form: FormData): Promise<FormState> {
  const { client, user } = await privateContext();
  const id = textField(form,"id"), revision = textField(form,"revision"), operation = textField(form,"operation");
  if (!validUuid(id) || !validRevision(revision) || !["trash","restore"].includes(operation)) return { status: "error", message: "记录状态已改变，请刷新后重试。" };
  try {
    let query = client.from("memories").update({ deleted_at: operation === "trash" ? new Date().toISOString() : null }).eq("user_id",user.id).eq("id",id).eq("updated_at",revision);
    query = operation === "trash" ? query.is("deleted_at",null) : query.not("deleted_at","is",null);
    const { data, error } = await query.select("id").maybeSingle();
    if (demoWriteBlocked(error)) return { status: "error", message: DEMO_SAVE_MESSAGE };
    if (error || !data) return { status: "error", message: "记录已被修改或操作未成功，请刷新核对。" };
  } catch { return { status: "error", message: "连接中断，请刷新后重试。" }; }
  revalidatePath("/memories"); revalidatePath("/");
  redirect(operation === "trash" ? "/memories?notice=removed" : "/memories?notice=restored");
}
