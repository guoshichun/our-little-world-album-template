import { unstable_rethrow } from "next/navigation";
import type { FormState } from "@/features/shared/forms";
import { validateMemory } from "./validation";

// The browser-to-app request can fail before the server action ever executes.
// Keep framework redirects intact; retain the draft for all other failures.
export async function submitMemoryDraft(
  save: (previous: FormState, form: FormData) => Promise<FormState>,
  previous: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    return await save(previous, form);
  } catch (error) {
    unstable_rethrow(error);
    return {
      status: "error",
      message: "连接中断，保存结果尚未确认。请先刷新时间轴核对，避免重复提交。",
      values: validateMemory(form).values,
    };
  }
}
