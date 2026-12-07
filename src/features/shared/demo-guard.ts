export const DEMO_SAVE_MESSAGE = "本地演示不会保存。这些内容是虚构的，也没有连接数据库。";

export function demoWriteBlocked(error: { code?: string } | null | undefined) {
  return error?.code === "DEMO";
}
