import "server-only";
import type { SiteSettings } from "@/types/database";
import type { LoadResult, PrivateContext } from "@/features/shared/private-data";
import type { SettingsValues } from "./validation";
import { DEFAULT_SETTINGS } from "./validation";

export async function loadSettings({ client, user }: PrivateContext): Promise<LoadResult<SiteSettings | null>> {
  try {
    const { data, error } = await client.from("site_settings").select("*")
      .eq("user_id", user.id).is("deleted_at", null).maybeSingle();
    if (error) return { data: null, error: "暂时无法读取网站资料，请稍后刷新重试。" };
    return { data, error: null };
  } catch { return { data: null, error: "暂时无法连接资料服务，请稍后刷新重试。" }; }
}

export type SettingsProfile=SettingsValues & Pick<SiteSettings,"theme"|"partner_a_avatar_media_id"|"partner_b_avatar_media_id">;
export function settingsValues(settings: SiteSettings | null): SettingsProfile {
  if (!settings) return { ...DEFAULT_SETTINGS,theme:"minimal-luxury",partner_a_avatar_media_id:null,partner_b_avatar_media_id:null };
  return {
    title: settings.title, welcome_message: settings.welcome_message,
    partner_a_name: settings.partner_a_name, partner_b_name: settings.partner_b_name,
    relationship_start_date: settings.relationship_start_date ?? "",
    timezone: settings.timezone, revision: settings.updated_at,
    theme:settings.theme,partner_a_avatar_media_id:settings.partner_a_avatar_media_id,partner_b_avatar_media_id:settings.partner_b_avatar_media_id,
  };
}
