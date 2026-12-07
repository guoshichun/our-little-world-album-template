export type FormState = {
  status: "idle" | "error" | "success";
  message: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

export const INITIAL_FORM_STATE: FormState = { status: "idle", message: "" };

export function textField(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function validUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function validRevision(value: string) {
  return value.length <= 64 && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
}
