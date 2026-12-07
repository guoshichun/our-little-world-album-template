"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { privateContext } from "@/features/shared/private-data";
import { textField, validRevision, validUuid, type FormState } from "@/features/shared/forms";
import { validateAnniversary } from "./validation";
import { DEMO_SAVE_MESSAGE, demoWriteBlocked } from "@/features/shared/demo-guard";

export async function saveAnniversary(_state: FormState, formData: FormData): Promise<FormState> {
  const { client, user } = await privateContext();
  const { values, errors, valid } = validateAnniversary(formData);
  if (!valid) return { status: "error", message: "请检查表单中标出的内容。", errors, values };
  const { id, revision, ...payload } = values;
  try {
    const result = id
      ? await client.from("anniversaries").update(payload).eq("id", id).eq("user_id", user.id)
        .eq("updated_at", revision).is("deleted_at", null).select("id").maybeSingle()
      : await client.from("anniversaries").insert({ ...payload, user_id: user.id }).select("id").single();
    if (demoWriteBlocked(result.error)) return { status: "error", message: DEMO_SAVE_MESSAGE, values };
    if (result.error) return { status: "error", message: "保存未成功，请稍后重试。", values };
    if (!result.data) return { status: "error", message: "记录已被修改或移除，请刷新后重试。", values };
  } catch { return { status: "error", message: "连接暂时中断，请刷新核对后重试。", values }; }
  for (const path of ["/", "/anniversaries", ...(id ? [`/anniversaries/${id}/edit`] : [])]) revalidatePath(path);
  redirect(`/anniversaries?notice=${id ? "updated" : "created"}`);
}

export async function removeAnniversary(_state: FormState, formData: FormData): Promise<FormState> {
  const { client, user } = await privateContext();
  const id = textField(formData, "id");
  const revision = textField(formData, "revision");
  if (!validUuid(id) || !validRevision(revision)) return { status: "error", message: "记录状态已失效，请刷新后重试。" };
  try {
    const { data, error } = await client.from("anniversaries").update({ deleted_at: new Date().toISOString() })
      .eq("id", id).eq("user_id", user.id).eq("updated_at", revision).is("deleted_at", null).select("id").maybeSingle();
    if (demoWriteBlocked(error)) return { status: "error", message: DEMO_SAVE_MESSAGE };
    if (error) return { status: "error", message: "移除未成功，请稍后重试。" };
    if (!data) return { status: "error", message: "记录已被修改或移除，请刷新后重试。" };
  } catch { return { status: "error", message: "连接暂时中断，请刷新核对后重试。" }; }
  for (const path of ["/", "/anniversaries", `/anniversaries/${id}/edit`]) revalidatePath(path);
  redirect("/anniversaries?notice=removed");
}
