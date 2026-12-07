"use server";

import { revalidatePath } from "next/cache";
import { privateContext } from "@/features/shared/private-data";
import { textField, validUuid, validRevision, type FormState } from "@/features/shared/forms";
import { validateMediaEdit } from "./validation";
import { DEMO_SAVE_MESSAGE, demoWriteBlocked } from "@/features/shared/demo-guard";

export async function saveMedia(_state: FormState, form: FormData): Promise<FormState> {
  const { client, user } = await privateContext();
  const { values, errors, valid } = validateMediaEdit(form);
  if (!valid) return { status: "error", message: "请检查表单中标出的内容。", errors, values };
  try {
    if (values.album_id) {
      const album = await client.from("albums").select("id").eq("user_id", user.id).eq("id", values.album_id).is("deleted_at", null).maybeSingle();
      if (album.error || !album.data) return { status: "error", message: "这个相册已不可用，请重新选择。", values };
    }
    const { data, error } = await client.from("media").update({ caption: values.caption, taken_on: values.taken_on || null, album_id: values.album_id || null })
      .eq("user_id", user.id).eq("id", values.id).eq("updated_at", values.revision).is("deleted_at", null).select("updated_at").maybeSingle();
    if (demoWriteBlocked(error)) return { status: "error", message: DEMO_SAVE_MESSAGE, values };
    if (error || !data) return { status: "error", message: "记录已被修改或保存未成功，请刷新核对。", values };
    values.revision = data.updated_at;
  } catch { return { status: "error", message: "连接中断，请刷新核对后重试。", values }; }
  for (const path of ["/", "/photos", "/albums", `/photos/${values.id}`, ...(values.album_id ? [`/albums/${values.album_id}`] : [])]) revalidatePath(path);
  return { status: "success", message: "照片资料已保存。", values };
}

export async function changeMedia(_state: FormState, form: FormData): Promise<FormState> {
  const { client, user } = await privateContext();
  const id = textField(form, "id"), revision = textField(form, "revision"), operation = textField(form, "operation");
  if (!validUuid(id) || !validRevision(revision) || !["favorite", "unfavorite", "trash", "restore", "cover"].includes(operation)) return { status: "error", message: "记录状态已改变，请刷新重试。" };
  try {
    if (operation === "cover") {
      const media = await client.from("media").select("id,album_id,mime_type,updated_at").eq("user_id", user.id).eq("id", id).is("deleted_at", null).maybeSingle();
      if (media.error || !media.data || media.data.updated_at !== revision || !media.data.album_id || !media.data.mime_type.startsWith("image/")) return { status: "error", message: "请选择相册中仍可用的图片作为封面。" };
      const album = await client.from("albums").select("id,updated_at").eq("user_id", user.id).eq("id", media.data.album_id).is("deleted_at", null).maybeSingle();
      if (!album.data || album.error) return { status: "error", message: "相册已不可用，请刷新后重试。" };
      const result = await client.from("albums").update({ cover_media_id: id }).eq("user_id", user.id).eq("id", album.data.id).eq("updated_at", album.data.updated_at).is("deleted_at", null).select("id").maybeSingle();
      if (demoWriteBlocked(result.error)) return { status: "error", message: DEMO_SAVE_MESSAGE };
      if (result.error || !result.data) return { status: "error", message: "封面尚未保存，请刷新核对。" };
      revalidatePath(`/albums/${album.data.id}`);
    } else {
      const payload = operation === "trash" || operation === "restore" ? { deleted_at: operation === "trash" ? new Date().toISOString() : null } : { is_favorite: operation === "favorite" };
      let query = client.from("media").update(payload).eq("user_id", user.id).eq("id", id).eq("updated_at", revision);
      query = operation === "restore" ? query.not("deleted_at", "is", null) : query.is("deleted_at", null);
      const { data, error } = await query.select("id").maybeSingle();
      if (demoWriteBlocked(error)) return { status: "error", message: DEMO_SAVE_MESSAGE };
      if (error || !data) return { status: "error", message: "记录已被修改或操作未成功，请刷新核对。" };
    }
  } catch { return { status: "error", message: "连接中断，请刷新核对后重试。" }; }
  for (const path of ["/", "/photos", `/photos/${id}`, "/albums", "/memories"]) revalidatePath(path);
  return { status: "success", message: operation === "trash" ? "已移入已移除列表，文件仍保留。" : operation === "restore" ? "已恢复。" : operation === "cover" ? "相册封面已更新。" : "收藏状态已更新。" };
}
