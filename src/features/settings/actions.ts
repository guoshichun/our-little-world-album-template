"use server";

import { revalidatePath } from "next/cache";
import { privateContext } from "@/features/shared/private-data";
import type { FormState } from "@/features/shared/forms";
import { validateSettings } from "./validation";
import { DEMO_SAVE_MESSAGE, demoWriteBlocked } from "@/features/shared/demo-guard";

export async function saveSettings(_state: FormState, formData: FormData): Promise<FormState> {
  const { client, user } = await privateContext();
  const { values, errors, valid } = validateSettings(formData);
  if (!valid) return { status: "error", message: "请检查表单中标出的内容。", errors, values };
  const { revision, relationship_start_date, ...fields } = values;
  const payload = { ...fields, relationship_start_date: relationship_start_date || null };
  try {
    const result = revision
      ? await client.from("site_settings").update(payload).eq("user_id", user.id)
        .eq("updated_at", revision).is("deleted_at", null).select("updated_at").maybeSingle()
      : await client.from("site_settings").insert({ ...payload, user_id: user.id }).select("updated_at").single();
    if (demoWriteBlocked(result.error)) return { status: "error", message: DEMO_SAVE_MESSAGE, values };
    if (result.error?.code === "23505" || (!result.error && !result.data)) {
      return { status: "error", message: "资料已被另一端修改，请刷新页面后重新编辑。", values };
    }
    if (result.error || !result.data) return { status: "error", message: "保存未成功，请稍后重试。", values };
    values.revision = result.data.updated_at;
  } catch { return { status: "error", message: "连接暂时中断，资料尚未确认保存，请刷新核对后重试。", values }; }
  for (const path of ["/", "/settings", "/anniversaries"]) revalidatePath(path);
  return { status: "success", message: "已保存，首页也已更新。", values };
}
