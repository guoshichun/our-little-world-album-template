# Migrations

Run `20261207000100_private_memory.sql` in the SQL editor of a new, empty Supabase project, or with the Supabase CLI against a local stack.

The file creates the tables and functions this Next.js app calls. It does not insert any rows.

Row Level Security is enabled and forced on every table. `authenticated` can read and write a row only when `auth.uid()` equals `user_id`. `anon` has no grants. The `private-media` bucket is not public; object paths must start with the signed-in user's id.

Use a new project for this app. Do not run the file on a database you already use.
