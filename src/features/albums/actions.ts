"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { privateContext } from "@/features/shared/private-data";
import { textField, validRevision, validUuid, type FormState } from "@/features/shared/forms";
import { DEMO_SAVE_MESSAGE, demoWriteBlocked } from "@/features/shared/demo-guard";

export async function saveAlbum(_state: FormState, form: FormData): Promise<FormState> {
  const { client, user } = await privateContext();
  const values = { id: textField(form, "id"), revision: textField(form, "revision"), name: textField(form, "name"), description: textField(form, "description") };
  const errors: Record<string, string> = {};
  if (!values.name || values.name.length > 120) errors.name = "请输入 1–120 个字的相册名称。";
  if (values.description.length > 10000) errors.description = "相册说明最多 10000 个字。";
  if (values.id && (!validUuid(values.id) || !validRevision(values.revision))) errors.id = "相册状态已改变，请刷新后重试。";
  if (Object.keys(errors).length) return { status: "error", message: "请检查表单中标出的内容。", errors, values };
  let savedId = values.id;
  try {
    const payload = { name: values.name, description: values.description };
    const result = values.id
      ? await client.from("albums").update(payload).eq("user_id", user.id).eq("id", values.id).eq("updated_at", values.revision).is("deleted_at", null).select("id").maybeSingle()
      : await client.from("albums").insert({ ...payload, user_id: user.id }).select("id").single();
    if (demoWriteBlocked(result.error)) return { status: "error", message: DEMO_SAVE_MESSAGE, values };
    if (result.error) return { status: "error", message: "相册尚未确认保存，请刷新核对后重试。", values };
    if (!result.data) return { status: "error", message: "相册已被修改或移除，请刷新后重试。", values };
    savedId = result.data.id;
  } catch { return { status: "error", message: "连接中断，请刷新核对相册是否已保存。", values }; }
  revalidatePath("/albums"); revalidatePath(`/albums/${savedId}`); revalidatePath("/");
  redirect(`/albums/${savedId}?notice=saved`);
}

export async function changeAlbumState(_state: FormState, form: FormData): Promise<FormState> {
  const { client, user } = await privateContext();
  const id = textField(form, "id"), revision = textField(form, "revision"), operation = textField(form, "operation");
  if (!validUuid(id) || !validRevision(revision) || !["trash", "restore"].includes(operation)) return { status: "error", message: "相册状态已改变，请刷新后重试。" };
  try {
    let query = client.from("albums").update({ deleted_at: operation === "trash" ? new Date().toISOString() : null }).eq("user_id", user.id).eq("id", id).eq("updated_at", revision);
    query = operation === "trash" ? query.is("deleted_at", null) : query.not("deleted_at", "is", null);
    const { data, error } = await query.select("id").maybeSingle();
    if (demoWriteBlocked(error)) return { status: "error", message: DEMO_SAVE_MESSAGE };
    if (error || !data) return { status: "error", message: "相册已被修改，或操作未成功，请刷新核对。" };
  } catch { return { status: "error", message: "连接中断，请刷新后核对。" }; }
  revalidatePath("/albums"); revalidatePath(`/albums/${id}`); revalidatePath("/");
  redirect(operation === "trash" ? "/albums?notice=removed" : `/albums/${id}?notice=restored`);
}
