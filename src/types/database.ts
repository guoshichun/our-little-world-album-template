import type { BrowseRow } from "@/features/archive/model";
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
// Hand-maintained subset of the versioned schema, not remotely generated.
type AuditRow = {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type SiteSettings = AuditRow & {
  title: string;
  welcome_message: string;
  partner_a_name: string;
  partner_b_name: string;
  partner_a_avatar_media_id: string | null;
  partner_b_avatar_media_id: string | null;
  relationship_start_date: string | null;
  timezone: string;
  theme: string;
};

export type Anniversary = AuditRow & {
  title: string;
  event_date: string;
  repeat_rule: "none" | "yearly";
  kind: "relationship" | "birthday" | "wedding" | "custom";
  note: string;
};

export type Album = AuditRow & { name: string; description: string; cover_media_id: string | null; sort_order: number };
export type Media = AuditRow & {
  album_id: string | null; storage_path: string; thumbnail_path: string | null;
  mime_type: string; byte_size: number; width: number | null; height: number | null;
  duration_ms: number | null; caption: string; taken_on: string | null; is_favorite: boolean;
};
export type Memory = AuditRow & { title: string; description: string; happened_on: string; cover_media_id: string | null };
export type MemoryMedia = AuditRow & { memory_id: string; media_id: string; sort_order: number };
export type Letter = AuditRow & { title: string; body: string; written_on: string; cover_media_id: string | null; status: "draft" | "published"; is_favorite: boolean };
export type DiaryEntry = AuditRow & { title: string; body_json: { format?: string; source?: string }; body_plain_text: string; entry_on: string };
export type DiaryMedia = AuditRow & { diary_id: string; media_id: string; sort_order: number };
export type DiaryTag = AuditRow & { diary_id: string; tag: string };
export type Wish = AuditRow & { title:string; description:string; category:string; status:"planned"|"in_progress"|"completed"; completed_on:string|null };
export type Trip = AuditRow & { title:string; destination:string; started_on:string; ended_on:string|null; description:string };
export type TripPhoto = AuditRow & { trip_id:string; media_id:string; sort_order:number };
export type Song = AuditRow & {title:string;artist:string;official_url:string|null;cover_media_id:string|null;playlist:string;note:string};

type Table<Row extends AuditRow, Required extends keyof Row> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Omit<Row, "id" | "user_id" | "created_at">>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      site_settings: Table<SiteSettings, "user_id">;
      anniversaries: Table<Anniversary, "user_id" | "title" | "event_date">;
      albums: Table<Album, "user_id" | "name">;
      media: Table<Media, "id" | "user_id" | "storage_path" | "mime_type" | "byte_size">;
      memories: Table<Memory, "user_id" | "title" | "happened_on">;
      memory_media: Table<MemoryMedia, "user_id" | "memory_id" | "media_id">;
      letters: Table<Letter, "user_id" | "title">;
      diary_entries: Table<DiaryEntry, "user_id" | "title" | "entry_on">;
      diary_media: Table<DiaryMedia, "user_id" | "diary_id" | "media_id">;
      diary_tags: Table<DiaryTag, "user_id" | "diary_id" | "tag">;
      wishes: Table<Wish,"user_id"|"title">;
      trips: Table<Trip,"user_id"|"title"|"destination"|"started_on">;
      trip_photos: Table<TripPhoto,"user_id"|"trip_id"|"media_id">;
      songs:Table<Song,"user_id"|"title">;
    };
    Views: { [_ in never]: never };
    Functions: {
      browse_private: {Args:{p_query:string;p_kind:string;p_trash:boolean;p_cursor_at:string|null;p_cursor_kind:string|null;p_cursor_id:string|null;p_limit:number};Returns:BrowseRow[]};
      restore_private: {Args:{p_kind:string;p_id:string;p_revision:string};Returns:string};
      export_private: {Args:Record<string,never>;Returns:Json};
      save_song:{Args:{p_id:string|null;p_revision:string|null;p_title:string;p_artist:string;p_official_url:string|null;p_cover_media_id:string|null;p_playlist:string;p_note:string};Returns:string};
      save_appearance:{Args:{p_revision:string;p_theme:string;p_avatar_a:string|null;p_avatar_b:string|null};Returns:string};
      save_wish: {
        Args: {p_id:string|null;p_revision:string|null;p_title:string;p_description:string;p_category:string;p_status:string;p_completed_on:string|null};
        Returns:string;
      };
      save_trip: {
        Args: {p_id:string|null;p_revision:string|null;p_title:string;p_destination:string;p_started_on:string;p_ended_on:string|null;p_description:string;p_media_ids:string[]};
        Returns:string;
      };
      save_letter: {
        Args: { p_id: string | null; p_revision: string | null; p_title: string; p_body: string; p_written_on: string; p_cover_media_id: string | null; p_status: string };
        Returns: string;
      };
      save_diary: {
        Args: { p_id: string | null; p_revision: string | null; p_title: string; p_source: string; p_entry_on: string; p_media_ids: string[]; p_tags: string[] };
        Returns: string;
      };
      list_diaries: {
        Args: { p_search: string; p_tag: string; p_from: string | null; p_to: string | null; p_cursor_date: string | null; p_cursor_id: string | null; p_limit: number; p_trash: boolean };
        Returns: DiaryEntry[];
      };
      save_memory: {
        Args: { p_id: string | null; p_revision: string | null; p_title: string; p_description: string; p_happened_on: string; p_media_ids: string[] };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
