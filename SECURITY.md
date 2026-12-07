# Security

Our Little World is a private journal for two people who share one login. Treat a deployment as confidential.

- Keep `.env`, `.env.local`, and hosting dashboards out of git. Commit `.env.example` only.
- The browser receives the Supabase URL and publishable key because the existing client reads `NEXT_PUBLIC_SUPABASE_*`. Do not put a service-role key, database password, or Netlify token in any variable, and never in a `NEXT_PUBLIC_` name.
- Apply `supabase/migrations` before signing anyone in. Row Level Security is enabled and forced. A row is visible only when `auth.uid()` matches `user_id`. Anonymous access has no policies.
- The `private-media` bucket is private. The browser does not receive a storage key. Image and video bytes go through the app after the session is checked.
- `ALLOWED_SUPABASE_USER_ID` is the one account allowed to sign in. Other authenticated users are signed out.
- `OLW_DEMO=1` renders fictional in-memory records and will not start when any Supabase host, key, allowed-user id, or hosting variable is set. Saves are rejected. With demo mode off, your own Supabase, Netlify, and Vercel settings are allowed. If startup says the project identifier is refused, use a new Supabase project, not an older one.
- `robots.txt` asks crawlers not to index the site, and responses send `noindex`.
- Demo names are 示例甲 and 示例乙. Do not file public issues that include real names, dates, photos, messages, or credentials.

If you fork the app and store real data, rotate any key that was ever pasted into a shell history, log, or screenshot.
