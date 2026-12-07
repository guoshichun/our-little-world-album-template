import { assertDemoIsolation } from "./lib/server/demo-mode.mjs";

export function register() {
  assertDemoIsolation(process.env);
}
