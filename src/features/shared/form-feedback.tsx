"use client";

import { useEffect, useRef } from "react";
import type { FormState } from "./forms";

export function FormFeedback({ state, reveal = false }: { state: FormState; reveal?: boolean }) {
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!reveal || !state.message || state.status === "idle") return;
    feedback.current?.focus({ preventScroll: true });
    feedback.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [state, reveal]);
  if (!state.message) return null;
  return <div ref={feedback} tabIndex={reveal ? -1 : undefined} className={`form-feedback ${state.status === "success" ? "success" : ""}`}
    role={state.status === "error" ? "alert" : "status"} aria-live="polite">{state.message}</div>;
}

export function FieldError({ name, state }: { name: string; state: FormState }) {
  return state.errors?.[name] ? <span className="field-error" id={`${name}-error`}>{state.errors[name]}</span> : null;
}
