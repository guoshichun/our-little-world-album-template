import { createHash } from "node:crypto";

// SHA-256 digests of Supabase project refs this template will not start with.
// Plaintext refs are not stored. A different project is allowed.
export const blockedIdentifierHashes = new Set([
  "10540b891a5a8f9aeef7eb23bcb73d0422e1f4f708a9f45304431aecd3f219c6",
  "001a46ee5ff288dd482afeb23bbf3c40a2ac749828340c0f9797f134972b4c41",
  "5707c7bd5001c0ffeba1aeb5b76aef58a9b9a997f4f1a8f863edb100e7123f3f",
]);

const blockedNames = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_SERVICE_KEY",
  "SUPABASE_JWT_SECRET",
  "ALLOWED_SUPABASE_USER_ID",
  "HEALTH_APP_URL",
  "NETLIFY",
  "NETLIFY_AUTH_TOKEN",
  "NETLIFY_SITE_ID",
  "NETLIFY_SITE_URL",
  "NETLIFY_DATABASE_URL",
  "NETLIFY_API_TOKEN",
  "NETLIFY_PAT",
  "SITE_ID",
  "DEPLOY_URL",
  "DEPLOY_PRIME_URL",
  "VERCEL",
  "VERCEL_ENV",
  "VERCEL_URL",
  "VERCEL_PROJECT_ID",
  "VERCEL_OIDC_TOKEN",
];

function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

/** @param {string} value */
export function identifiersIn(value) {
  const found = new Set();
  const text = String(value).toLowerCase();
  for (const match of text.matchAll(/(?:^|[^a-z0-9])([a-z0-9]{20})\.supabase\.co\b/g)) {
    found.add(match[1]);
  }
  return found;
}

/**
 * Refuses Supabase project refs in the denylist.
 * A caller's own Supabase, Netlify, or Vercel settings are not refused here.
 * @param {NodeJS.ProcessEnv} env
 * @param {Set<string>} [hashes]
 */
export function originalProjectProblems(env, hashes = blockedIdentifierHashes) {
  const problems = [];
  for (const value of Object.values(env)) {
    if (!value || typeof value !== "string") continue;
    for (const id of identifiersIn(value)) {
      if (hashes.has(digest(id))) {
        problems.push("Use a new Supabase project. This identifier is not allowed.");
        break;
      }
    }
  }
  return [...new Set(problems)];
}

/** @param {NodeJS.ProcessEnv} env */
export function demoProblems(env) {
  if (env.OLW_DEMO !== "1") return [];
  const problems = [];
  if (blockedNames.some(name => env[name])) problems.push("demo refuses every database, Auth, and hosting setting.");
  for (const [name, value] of Object.entries(env)) {
    if (!value) continue;
    if (/supabase/i.test(name) || name.startsWith("NETLIFY") || name.startsWith("VERCEL")) {
      problems.push("demo refuses every database, Auth, and hosting setting.");
    }
    if (/supabase\.co|pooler\.supabase\.com|netlify\.app|vercel\.app/i.test(value)) {
      problems.push("demo refuses a hosted project URL.");
    }
  }
  return [...new Set(problems)];
}

/** @param {NodeJS.ProcessEnv} env */
export function demoMode(env) {
  return env.OLW_DEMO === "1" && demoProblems(env).length === 0;
}

/**
 * Demo mode refuses every backend and hosting setting.
 * Outside demo mode, only denylisted Supabase project refs are refused.
 * @param {NodeJS.ProcessEnv} env
 * @param {Set<string>} [hashes]
 */
export function assertDemoIsolation(env, hashes = blockedIdentifierHashes) {
  const original = originalProjectProblems(env, hashes);
  if (original.length) throw new Error("Our Little World: " + original[0]);
  const problems = demoProblems(env);
  if (problems.length) throw new Error("Our Little World demo: " + problems[0]);
}
