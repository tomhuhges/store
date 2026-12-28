# Keep or bin

A private feed of hand-picked things. React and Vite on GitHub Pages, with Supabase for sign-in, picks, photos and marks.

The Pages address is public, but it only serves the sign-in screen and the code. Picks, photos and marks come from Supabase, and only the owner's account can read them.

## Set up

1. **Account.** In Supabase, go to Authentication > Users > Add user, and create yourself with an email and password. Under Authentication > Sign In / Providers, turn off new sign-ups.
2. **Database.** Paste `supabase/schema.sql` into the SQL editor and run it. The first account becomes the owner.
3. **Repo settings.** Under Settings > Secrets and variables > Actions:
   - Variable `SUPABASE_URL`: the project URL
   - Variable `SUPABASE_PUBLISHABLE_KEY`: the publishable key
   - Secret `SUPABASE_SECRET_KEY`: the secret key. Never put this one in a variable or in the code.
4. **Pages.** Under Settings > Pages, set the source to GitHub Actions. A private repo needs GitHub Pro for this.
5. **First run.** Under Actions, run "Sync picks and marks", then "Deploy site".

## How it works

- `data/` holds the picks. Pushing a change there runs the sync job, which sends new picks and photos to Supabase.
- The same job writes the current marks back to `data/marks.json`, on each push and early every Monday and Thursday. The file is a copy: marks made on the site always win.
- Adding a pick: append to `data/items.json` with the next `item-NN` id, and put its photo in `data/img/`.

## Run it locally

`npm install`, then `npm run dev`. With no Supabase settings it reads `data/` directly and keeps marks in localStorage. To use the real database, put `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` (the publishable key) in `.env.local`.

`npm test` checks the database rules in an in-memory Postgres.

## Supabase in Claude Code

`.mcp.json` connects Claude Code to this one Supabase project, only in this repo. It reads an access token from `SUPABASE_ACCESS_TOKEN`. In Claude's cloud environment the token is saved as a network secret for `mcp.supabase.com` instead. The token never goes in the repo.
