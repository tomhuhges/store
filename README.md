# Tomshop

A private feed of hand-picked things. React and Vite on GitHub Pages, with Supabase for sign-in, picks, photos and marks.

The Pages address is public, but it only serves the sign-in screen and the code. Picks, photos and marks come from Supabase, and only the owner's account can read them.

## Set up

1. **Account.** In Supabase, go to Authentication > Users > Add user, and create yourself with an email and password. Under Authentication > Sign In / Providers, turn off new sign-ups.
2. **Database.** Paste `supabase/schema.sql` into the SQL editor and run it. The first account becomes the owner.
3. **Secret key.** In the repo, under Settings > Secrets and variables > Actions, add a secret `SUPABASE_SECRET_KEY` with Supabase's secret key. Never put it in a file. The project URL and publishable key are public and live in `.env.production`.
4. **Pages.** Under Settings > Pages, set the source to GitHub Actions. A private repo needs GitHub Pro for this.
5. **First run.** Under Actions, run "Sync picks and marks", then "Deploy site".

## How it works

- `data/` holds the picks. Pushing a change there runs the sync job, which sends new picks and photos to Supabase.
- The same job writes the current marks back to `data/marks.json`, on each push and early every Monday and Thursday. The file is a copy: marks made on the site always win.
- Things with a `price` show under "To buy". Leave `price` empty for places, films and reading, which show under "To read and visit".
- Adding a pick: append to `data/items.json` with the next `item-NN` id, with `photo` set to the address of the shop's full-size picture. The sync job fetches it into `data/photos/` and fills in `img`. If a shop refuses, the job shows a warning; put a large picture in `data/photos/` by hand and set `img`. Add `"crop":"right"` when the product sits at the right of a wide picture.

- The sync job also makes three smaller AVIF copies of each photo. The site picks the size that fits the screen.
- The build puts the sign-in screen and styles straight into `index.html` (`scripts/prerender.mjs`), and the Supabase library loads only when needed. Signed in, the site draws from the last visit's data, kept in localStorage until sign-out, then refreshes it.

## Run it locally

`npm install`, then `npm run dev`. With no Supabase settings it reads `data/` directly and keeps marks in localStorage. To use the real database, run `npm run dev -- --mode production`.

`npm test` checks the database rules in an in-memory Postgres.

## Supabase in Claude Code

`.mcp.json` connects Claude Code to this one Supabase project, only in this repo. It reads an access token from `SUPABASE_ACCESS_TOKEN`. In Claude's cloud environment the token is saved as a network secret for `mcp.supabase.com` instead. The token never goes in the repo.
