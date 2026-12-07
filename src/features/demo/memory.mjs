const owner = "11111111-1111-4111-8111-111111111111";

const mediaId = {
  window: "a1000001-0000-4000-8000-000000000001",
  paper: "a1000001-0000-4000-8000-000000000002",
  sea: "a1000001-0000-4000-8000-000000000003",
  tea: "a1000001-0000-4000-8000-000000000004",
};
const albumId = {
  walk: "b1000001-0000-4000-8000-000000000001",
  desk: "b1000001-0000-4000-8000-000000000002",
};
const memoryId = {
  walk: "c1000001-0000-4000-8000-000000000001",
  bookshop: "c1000001-0000-4000-8000-000000000002",
};
const letterId = {
  published: "d1000001-0000-4000-8000-000000000001",
  draft: "d1000001-0000-4000-8000-000000000002",
};
const diaryId = {
  tuesday: "e1000001-0000-4000-8000-000000000001",
  soup: "e1000001-0000-4000-8000-000000000002",
};

function stamp(day, time = "08:00:00.000Z") {
  return `${day}T${time}`;
}

function audit(id, day) {
  return { id, user_id: owner, created_at: stamp(day), updated_at: stamp(day), deleted_at: null };
}

function media(id, album, caption, day, favorite = false) {
  return {
    ...audit(id, day),
    album_id: album,
    storage_path: `${owner}/${id}/original.png`,
    thumbnail_path: `${owner}/${id}/thumbnail.webp`,
    mime_type: "image/png",
    byte_size: 2048,
    width: 1200,
    height: 900,
    duration_ms: null,
    caption,
    taken_on: day,
    is_favorite: favorite,
  };
}

const tables = {
  site_settings: [{
    ...audit("f1000001-0000-4000-8000-000000000001", "2026-06-01"),
    title: "示例的小小世界",
    welcome_message: "示例内容。",
    partner_a_name: "示例甲",
    partner_b_name: "示例乙",
    partner_a_avatar_media_id: mediaId.window,
    partner_b_avatar_media_id: mediaId.paper,
    relationship_start_date: "2014-11-11",
    timezone: "Asia/Shanghai",
    theme: "minimal-luxury",
  }],
  anniversaries: [
    { ...audit("f2000001-0000-4000-8000-000000000001", "2014-11-11"), title: "示例相识日", event_date: "2014-11-11", repeat_rule: "yearly", kind: "relationship", note: "示例内容。" },
    { ...audit("f2000001-0000-4000-8000-000000000002", "2024-06-02"), title: "示例甲的虚构生日", event_date: "2000-01-01", repeat_rule: "yearly", kind: "birthday", note: "示例内容。" },
    { ...audit("f2000001-0000-4000-8000-000000000003", "2026-08-18"), title: "示例：一起看海", event_date: "2026-08-18", repeat_rule: "none", kind: "custom", note: "示例内容。" },
  ],
  albums: [
    { ...audit(albumId.walk, "2026-04-12"), name: "示例相册 · 城市散步", description: "虚构插画，不是照片。", cover_media_id: mediaId.window, sort_order: 0 },
    { ...audit(albumId.desk, "2026-09-03"), name: "示例相册 · 桌面静物", description: "几何色块，没有人物。", cover_media_id: mediaId.tea, sort_order: 1 },
  ],
  media: [
    media(mediaId.window, albumId.walk, "示例插画 · 窗边", "2026-04-12", true),
    media(mediaId.paper, albumId.walk, "示例插画 · 纸飞机", "2026-04-13"),
    media(mediaId.sea, albumId.walk, "示例插画 · 海平线", "2026-08-18"),
    media(mediaId.tea, albumId.desk, "示例插画 · 两杯茶", "2026-09-03"),
  ],
  memories: [
    { ...audit(memoryId.walk, "2026-04-12"), title: "示例回忆：第一次一起散步", description: "示例内容。两个人沿着示例街走了一小段。", happened_on: "2026-04-12", cover_media_id: mediaId.window },
    { ...audit(memoryId.bookshop, "2026-09-03"), title: "示例回忆：雨天的书店", description: "虚构故事。他们在示例书店翻了一本不存在的画册。", happened_on: "2026-09-03", cover_media_id: mediaId.tea },
  ],
  memory_media: [
    { ...audit("c2000001-0000-4000-8000-000000000001", "2026-04-12"), memory_id: memoryId.walk, media_id: mediaId.window, sort_order: 0 },
    { ...audit("c2000001-0000-4000-8000-000000000002", "2026-04-12"), memory_id: memoryId.walk, media_id: mediaId.paper, sort_order: 1 },
    { ...audit("c2000001-0000-4000-8000-000000000003", "2026-09-03"), memory_id: memoryId.bookshop, media_id: mediaId.tea, sort_order: 0 },
  ],
  letters: [
    { ...audit(letterId.published, "2026-05-20"), title: "示例情书：写给未来的我们", body: "这是一封虚构的信。示例甲写给示例乙，内容只为展示版式。", written_on: "2026-05-20", cover_media_id: mediaId.paper, status: "published", is_favorite: true },
    { ...audit(letterId.draft, "2026-11-02"), title: "示例草稿：还没寄出的句子", body: "示例内容。", written_on: "2026-11-02", cover_media_id: null, status: "draft", is_favorite: false },
  ],
  diary_entries: [
    { ...audit(diaryId.tuesday, "2026-10-07"), title: "示例日记：普通的星期二", body_json: { format: "olw-markdown-v1", source: "虚构日记。今天只是把示例插画放进相册。" }, body_plain_text: "虚构日记。今天只是把示例插画放进相册。", entry_on: "2026-10-07" },
    { ...audit(diaryId.soup, "2026-11-18"), title: "示例日记：试着做了一道汤", body_json: { format: "olw-markdown-v1", source: "虚构日记。汤的名字是示例清汤，没有真实食谱。" }, body_plain_text: "虚构日记。汤的名字是示例清汤，没有真实食谱。", entry_on: "2026-11-18" },
  ],
  diary_media: [
    { ...audit("e2000001-0000-4000-8000-000000000001", "2026-11-18"), diary_id: diaryId.soup, media_id: mediaId.tea, sort_order: 0 },
  ],
  diary_tags: [
    { ...audit("e3000001-0000-4000-8000-000000000001", "2026-10-07"), diary_id: diaryId.tuesday, tag: "示例" },
    { ...audit("e3000001-0000-4000-8000-000000000002", "2026-11-18"), diary_id: diaryId.soup, tag: "日常" },
  ],
  wishes: [
    { ...audit("a2000001-0000-4000-8000-000000000001", "2026-03-01"), title: "示例愿望：一起去看一次极光", description: "虚构计划，没有机票或城市。", category: "远方", status: "planned", completed_on: null },
    { ...audit("a2000001-0000-4000-8000-000000000002", "2026-07-04"), title: "示例愿望：学会一首二重奏", description: "虚构曲目，不是任何已出版的歌。", category: "日常", status: "in_progress", completed_on: null },
  ],
  trips: [
    { ...audit("a3000001-0000-4000-8000-000000000001", "2026-08-16"), title: "示例旅行：虚构海岸", destination: "示例湾", started_on: "2026-08-16", ended_on: "2026-08-18", description: "虚构目的地。沿途只有色块插画。" },
  ],
  trip_photos: [
    { ...audit("a4000001-0000-4000-8000-000000000001", "2026-08-18"), trip_id: "a3000001-0000-4000-8000-000000000001", media_id: mediaId.sea, sort_order: 0 },
  ],
  songs: [
    { ...audit("a5000001-0000-4000-8000-000000000001", "2026-06-15"), title: "示例曲 · 慢半拍", artist: "示例乐队", official_url: null, cover_media_id: mediaId.paper, playlist: "示例歌单", note: "虚构曲目，没有外链。" },
  ],
};

export const demoUser = {
  id: owner,
  email: "demo-a@example.com",
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-01-01T00:00:00.000Z",
};

const DEMO_ERROR = { code: "DEMO", message: "演示模式不会保存数据。" };

class DemoWrite {
  select() { return this; }
  eq() { return this; }
  is() { return this; }
  not() { return this; }
  in() { return this; }
  order() { return this; }
  limit() { return this; }
  maybeSingle() { return this; }
  single() { return this; }
  abortSignal() { return this; }
  retry() { return this; }
  then(resolve, reject) {
    return Promise.resolve({ data: null, error: DEMO_ERROR }).then(resolve, reject);
  }
}

class DemoQuery {
  constructor(rows) {
    this.rows = rows.map(row => ({ ...row }));
    this.filters = [];
    this.orders = [];
    this.limitCount = Infinity;
    this.single = false;
    this.head = false;
  }
  select(_columns, options = {}) { this.head = options.head === true; return this; }
  eq(key, value) { this.filters.push(row => row[key] === value); return this; }
  is(key, value) { this.filters.push(row => (row[key] ?? null) === value); return this; }
  not(key, operator, value) {
    if (operator === "is") this.filters.push(row => (row[key] ?? null) !== value);
    return this;
  }
  gt(key, value) { this.filters.push(row => row[key] > value); return this; }
  gte(key, value) { this.filters.push(row => row[key] >= value); return this; }
  lte(key, value) { this.filters.push(row => row[key] <= value); return this; }
  in(key, values) { const allowed = new Set(values); this.filters.push(row => allowed.has(row[key])); return this; }
  or() { return this; }
  order(key, options = {}) { this.orders.push({ key, ascending: options.ascending !== false }); return this; }
  limit(count) { this.limitCount = count; return this; }
  maybeSingle() { this.single = true; return this; }
  single() { this.single = true; return this; }
  abortSignal() { return this; }
  retry() { return this; }
  insert() { return new DemoWrite(); }
  update() { return new DemoWrite(); }
  upsert() { return new DemoWrite(); }
  delete() { return new DemoWrite(); }
  then(resolve, reject) {
    try {
      let rows = this.rows.filter(row => this.filters.every(filter => filter(row)));
      for (const order of [...this.orders].reverse()) {
        rows.sort((left, right) => {
          if (left[order.key] === right[order.key]) return 0;
          const before = left[order.key] < right[order.key];
          return order.ascending ? (before ? -1 : 1) : (before ? 1 : -1);
        });
      }
      rows = rows.slice(0, this.limitCount);
      resolve(this.head
        ? { data: null, error: null, count: rows.length }
        : this.single
          ? { data: rows[0] ?? null, error: null, count: rows.length }
          : { data: rows, error: null, count: rows.length });
    } catch (error) { reject(error); }
  }
}

function settled(result) {
  const wrapped = {
    abortSignal() { return wrapped; },
    retry() { return wrapped; },
    then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); },
  };
  return wrapped;
}

function listDiaries(args = {}) {
  let rows = tables.diary_entries.filter(row => args.p_trash ? row.deleted_at : !row.deleted_at);
  const search = String(args.p_search ?? "").trim();
  const tag = String(args.p_tag ?? "").trim();
  if (search) rows = rows.filter(row => row.title.includes(search) || row.body_plain_text.includes(search));
  if (tag) {
    const ids = new Set(tables.diary_tags.filter(item => item.tag === tag && !item.deleted_at).map(item => item.diary_id));
    rows = rows.filter(row => ids.has(row.id));
  }
  if (args.p_from) rows = rows.filter(row => row.entry_on >= args.p_from);
  if (args.p_to) rows = rows.filter(row => row.entry_on <= args.p_to);
  rows.sort((left, right) => right.entry_on.localeCompare(left.entry_on) || right.id.localeCompare(left.id));
  if (args.p_cursor_date && args.p_cursor_id) {
    rows = rows.filter(row => row.entry_on < args.p_cursor_date || (row.entry_on === args.p_cursor_date && row.id < args.p_cursor_id));
  }
  return rows.slice(0, args.p_limit ?? 25).map(row => ({ ...row }));
}

function excerpt(value) {
  return String(value ?? "").slice(0, 180);
}

function browseRows() {
  const rows = [];
  for (const row of tables.albums) rows.push({ kind: "albums", id: row.id, title: row.name, excerpt: excerpt(row.description), sort_at: row.created_at, revision: row.updated_at, deleted_at: row.deleted_at, restorable: false });
  for (const row of tables.media) rows.push({ kind: "media", id: row.id, title: row.caption || "示例插画", excerpt: "虚构插画", sort_at: row.created_at, revision: row.updated_at, deleted_at: row.deleted_at, restorable: false });
  for (const row of tables.memories) rows.push({ kind: "memories", id: row.id, title: row.title, excerpt: excerpt(row.description), sort_at: stamp(row.happened_on), revision: row.updated_at, deleted_at: row.deleted_at, restorable: false });
  for (const row of tables.letters) rows.push({ kind: "letters", id: row.id, title: row.title, excerpt: excerpt(row.body), sort_at: stamp(row.written_on), revision: row.updated_at, deleted_at: row.deleted_at, restorable: false });
  for (const row of tables.diary_entries) rows.push({ kind: "diary_entries", id: row.id, title: row.title, excerpt: excerpt(row.body_plain_text), sort_at: stamp(row.entry_on), revision: row.updated_at, deleted_at: row.deleted_at, restorable: false });
  for (const row of tables.anniversaries) rows.push({ kind: "anniversaries", id: row.id, title: row.title, excerpt: excerpt(row.note), sort_at: stamp(row.event_date), revision: row.updated_at, deleted_at: row.deleted_at, restorable: false });
  for (const row of tables.wishes) rows.push({ kind: "wishes", id: row.id, title: row.title, excerpt: excerpt(row.description), sort_at: row.created_at, revision: row.updated_at, deleted_at: row.deleted_at, restorable: false });
  for (const row of tables.trips) rows.push({ kind: "trips", id: row.id, title: row.title, excerpt: excerpt(row.destination), sort_at: stamp(row.started_on), revision: row.updated_at, deleted_at: row.deleted_at, restorable: false });
  for (const row of tables.songs) rows.push({ kind: "songs", id: row.id, title: row.title, excerpt: excerpt(row.artist), sort_at: row.created_at, revision: row.updated_at, deleted_at: row.deleted_at, restorable: false });
  return rows;
}

function browsePrivate(args = {}) {
  if (args.p_trash) return [];
  let rows = browseRows().filter(row => !row.deleted_at);
  if (args.p_kind) rows = rows.filter(row => row.kind === args.p_kind);
  const query = String(args.p_query ?? "").trim();
  if (query) rows = rows.filter(row => row.title.includes(query) || row.excerpt.includes(query));
  rows.sort((left, right) => right.sort_at.localeCompare(left.sort_at) || left.kind.localeCompare(right.kind) || right.id.localeCompare(left.id));
  if (args.p_cursor_at && args.p_cursor_kind && args.p_cursor_id) {
    rows = rows.filter(row => row.sort_at < args.p_cursor_at
      || (row.sort_at === args.p_cursor_at && (row.kind > args.p_cursor_kind || (row.kind === args.p_cursor_kind && row.id < args.p_cursor_id))));
  }
  return rows.slice(0, args.p_limit ?? 25);
}

export function demoClient() {
  return {
    from(table) { return new DemoQuery(tables[table] ?? []); },
    rpc(name, args) {
      if (name === "list_diaries") return settled({ data: listDiaries(args), error: null });
      if (name === "browse_private") return settled({ data: browsePrivate(args), error: null });
      return settled({ data: null, error: DEMO_ERROR });
    },
    storage: { from() { return { upload: async () => ({ data: null, error: DEMO_ERROR }), remove: async () => ({ data: null, error: DEMO_ERROR }), createSignedUrl: async () => ({ data: null, error: DEMO_ERROR }), createSignedUploadUrl: async () => ({ data: null, error: DEMO_ERROR }) }; } },
  };
}

export const demoCatalog = { owner, mediaId, tables };
