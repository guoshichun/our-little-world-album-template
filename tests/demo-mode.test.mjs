import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { assertDemoIsolation, blockedIdentifierHashes, demoMode } from "../src/lib/server/demo-mode.mjs";
import { demoClient, demoUser } from "../src/features/demo/memory.mjs";

const ownProject = "newownerprojectabcx";

test("demo mode stays off unless it is explicitly isolated", () => {
  assert.equal(demoMode({}), false);
  assert.equal(demoMode({ OLW_DEMO: "1" }), true);
  assert.equal(demoMode({ OLW_DEMO: "1", NEXT_PUBLIC_SUPABASE_URL: `https://${ownProject}.supabase.co` }), false);
  assert.throws(() => assertDemoIsolation({ OLW_DEMO: "1", NEXT_PUBLIC_SUPABASE_URL: `https://${ownProject}.supabase.co` }), /demo refuses/);
  assert.throws(() => assertDemoIsolation({ OLW_DEMO: "1", ALLOWED_SUPABASE_USER_ID: "11111111-1111-4111-8111-111111111111" }), /demo refuses/);
  assert.throws(() => assertDemoIsolation({ OLW_DEMO: "1", NETLIFY: "true" }), /demo refuses/);
  assert.throws(() => assertDemoIsolation({ OLW_DEMO: "1", VERCEL: "1", VERCEL_ENV: "production" }), /demo refuses/);
  assert.throws(() => assertDemoIsolation({ OLW_DEMO: "1", HEALTH_APP_URL: "https://health.example" }), /demo refuses/);
  assert.doesNotThrow(() => assertDemoIsolation({ OLW_DEMO: "1" }));
});

test("a new Supabase project can start when demo mode is off", () => {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: `https://${ownProject}.supabase.co`,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
    ALLOWED_SUPABASE_USER_ID: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    NETLIFY: "true",
    NETLIFY_SITE_ID: "new-site",
    VERCEL: "1",
    VERCEL_ENV: "production",
    VERCEL_PROJECT_ID: "prj_new",
  };
  assert.equal(demoMode(env), false);
  assert.doesNotThrow(() => assertDemoIsolation(env));
});

test("denylisted Supabase project refs are refused even when demo mode is off", () => {
  const sentinel = "templateblockedref01";
  const hashes = new Set([createHash("sha256").update(sentinel).digest("hex")]);
  assert.throws(() => assertDemoIsolation({
    NEXT_PUBLIC_SUPABASE_URL: `https://${sentinel}.supabase.co`,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
    NETLIFY: "true",
  }, hashes), /not allowed/);
  assert.equal(blockedIdentifierHashes.size, 3);
  for (const digest of [
    "10540b891a5a8f9aeef7eb23bcb73d0422e1f4f708a9f45304431aecd3f219c6",
    "001a46ee5ff288dd482afeb23bbf3c40a2ac749828340c0f9797f134972b4c41",
    "5707c7bd5001c0ffeba1aeb5b76aef58a9b9a997f4f1a8f863edb100e7123f3f",
  ]) {
    assert.equal(blockedIdentifierHashes.has(digest), true);
  }
  const supplied = process.env.OLW_ORIGINAL_REFS;
  if (supplied) {
    const refs = supplied.split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
    assert.equal(refs.length, blockedIdentifierHashes.size);
    for (const ref of refs) {
      assert.equal(blockedIdentifierHashes.has(createHash("sha256").update(ref).digest("hex")), true);
      assert.throws(() => assertDemoIsolation({ NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co` }), /not allowed/);
    }
    assert.equal(refs.includes(ownProject), false);
  }
  const guard = readFileSync(new URL("../src/lib/server/demo-mode.mjs", import.meta.url), "utf8");
  assert.equal(/[a-z0-9]{20}\.supabase\.co/.test(guard), false);
});

test("demo records are fictional and stay in memory", async () => {
  const client = demoClient();
  const settings = await client.from("site_settings").select("*").eq("user_id", demoUser.id).is("deleted_at", null).maybeSingle();
  const memories = await client.from("memories").select("*").eq("user_id", demoUser.id).is("deleted_at", null);
  const photos = await client.from("media").select("*").is("deleted_at", null);
  const diaries = await client.rpc("list_diaries", { p_search: "", p_tag: "", p_trash: false, p_limit: 10 });
  const search = await client.rpc("browse_private", { p_query: "示例", p_kind: "", p_trash: false, p_limit: 25 });
  assert.equal(settings.data.partner_a_name, "示例甲");
  assert.equal(settings.data.partner_b_name, "示例乙");
  assert.equal(demoUser.email, "demo-a@example.com");
  assert.ok(memories.data.every(row => row.title.startsWith("示例")));
  assert.equal(memories.data.length, 2);
  assert.equal(photos.data.length, 4);
  assert.ok(photos.data.every(row => row.caption.startsWith("示例")));
  assert.equal(diaries.data.length, 2);
  assert.ok(search.data.length >= 2);
  const refused = await client.rpc("save_memory", {}).abortSignal(AbortSignal.timeout(10));
  assert.equal(refused.error.code, "DEMO");
  const write = await client.from("letters").update({ title: "changed" }).eq("id", memories.data[0].id);
  assert.equal(write.error.code, "DEMO");
  const again = await client.from("memories").select("title").eq("id", memories.data[0].id).maybeSingle();
  assert.equal(again.data.title, memories.data[0].title);
});

test("checked-in demo source has no personal or production markers", () => {
  const source = [
    "src/features/demo/memory.mjs",
    "src/lib/server/demo-mode.mjs",
    ".env.example",
    "README.md",
  ].map(path => readFileSync(new URL("../" + path, import.meta.url), "utf8")).join("\n");
  assert.equal(/@qq\.com|supabase\.co\/[a-z0-9]{20}|netlify\.app|eyJ[A-Za-z0-9_-]{20,}/.test(source), false);
  assert.match(source, /示例甲/);
  assert.match(source, /示例乙/);
});
