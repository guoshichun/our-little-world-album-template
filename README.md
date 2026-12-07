# Our Little World

Our Little World is a private journal for two people who share one login: photos, letters, a diary, anniversaries, trips, and songs. The interface is cream and light brown. This repository is a template with fictional demo data.

![Home](docs/demo/home.png)

No database:

```bash
npm ci
OLW_DEMO=1 npm run dev
```

Open the printed local URL. You are signed in as 示例甲 and 示例乙. Nothing is saved.

Deploy your own:

1. Create a new empty Supabase project and run [`supabase/migrations/20261207000100_private_memory.sql`](supabase/migrations/20261207000100_private_memory.sql).
2. Create one user in Authentication and set the three variables from [`.env.example`](.env.example) on Netlify.
3. Do not set `OLW_DEMO`.

If startup says the project identifier is refused, use a new Supabase project, not an older one. Demo mode also refuses to start when any Supabase or hosting variable is set.

## Features

- One shared email login. Other accounts are signed out.
- Home with days together, recent pictures, stories, diary lines, and the next anniversary.
- Albums and a private photo library. Files are served through the app, not a public storage URL.
- A memory timeline, letters, and a diary with tags.
- Anniversaries, a wish list, trips, and a song list that stores links you choose.
- Search and a recycle bin.
- JSON and media export once a database is connected. Demo mode refuses export.
- Row Level Security on every content table. A row is readable only by its owner.

## Tech stack

- Next.js 16 and React 19
- TypeScript
- Supabase Auth, Postgres, and Storage
- Netlify (optional host; no site id is stored in git)
- Node.js 24 (`engines.node` is `24.x`; Netlify `NODE_VERSION` is `24`)
- Tailwind CSS 4

## Setup

### 1. Create a Supabase project

Create a new empty project. In the SQL editor, run the migration linked above. See [migrations/README.md](supabase/migrations/README.md).

In Authentication, keep email enabled. Create one user and copy that user's id. The app allows only that id. There is no public sign-up page.

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Replace every `your-...` placeholder. Never commit `.env.local`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable or anon key |
| `ALLOWED_SUPABASE_USER_ID` | The one user id allowed to sign in |

Leave `HEALTH_APP_URL` unset unless you deploy a separate app and want a link in the sidebar. It must be an `https` origin with no path.

### 3. Run locally

```bash
npm ci
npm run dev
```

Open the login page. Without Supabase configured, the form explains that sign-in is not ready.

Useful checks:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

### 4. Deploy

1. Import this repository into a new Netlify project you control. This template does not name a production site.
2. Apply the same migration to that Supabase project.
3. Set the three variables from `.env.example` in the host dashboard. Do not put a service-role key or a deploy token in git.
4. Leave `OLW_DEMO` unset.

## More screens

![Home on a narrow screen](docs/demo/home-mobile.png)
![Albums](docs/demo/albums.png)
![Memories](docs/demo/memories.png)
![Letters](docs/demo/letters.png)
![Diary](docs/demo/diary.png)
![Anniversaries](docs/demo/anniversaries.png)
![Trips](docs/demo/trips.png)
![Settings](docs/demo/settings.png)

## Security

Read [SECURITY.md](SECURITY.md) before you store anything real.

- Secrets stay in the host's environment, not in git.
- Row Level Security is on and forced. The two people share one account; they do not get a second login here.
- The media bucket is private.
- `robots.txt` asks crawlers not to index the site, and responses send `noindex`.
- If startup says the project identifier is refused, use a new Supabase project, not an older one. Demo mode also refuses to start when any Supabase or hosting variable is set.

## Project layout

- `src/app` — pages for home, albums, memories, letters, diary, anniversaries, wishes, trips, music, search, and settings
- `src/features` — data loading and forms
- `src/features/demo` — fictional in-memory records used only when `OLW_DEMO=1`
- `supabase/migrations` — empty-schema SQL with access policies
- `public/placeholder.svg` — a drawing, not a photograph

## License

[MIT](LICENSE)

## 中文简介

这是一个给两个人共用一个账号的私人回忆站模板，可以放相册、时间轴、情书、日记、纪念日、愿望、旅行和歌曲。界面是奶油色和浅棕色。仓库里是虚构的示例内容。

本地需要 Node.js 24，和 `package.json` 里的 `engines`、以及 `netlify.toml` 的 `NODE_VERSION` 一致。只想看界面时，运行：

```bash
npm ci
OLW_DEMO=1 npm run dev
```

页面顶部会写着「本地演示 · 虚构数据 · 未连接数据库」。演示人物是示例甲和示例乙。保存会被拒绝。只要环境里有 Supabase 或托管变量，演示模式就会拒绝启动。

要部署你自己的站点，先新建一个空的 Supabase 项目并执行 `supabase/migrations` 里的 SQL，在 Authentication 里创建一个用户，再把 `.env.example` 里的三个变量填到 Netlify。不要设置 `OLW_DEMO`。如果启动时提示项目标识不可用，请换一个新的 Supabase 项目。不要把 service role、数据库密码或 Netlify 令牌提交到 Git。
