# Passportometer

Ten questions about your country, 15 seconds each. Then your own border control decides whether to let you in.

## Run it

```sh
npm install
npm run dev
```

The dev server has no `/api`, so you'll be asked to pick a country. To run the whole thing, including country lookup and reports:

```sh
npm run build
npx wrangler d1 execute passportometer --local --file worker/schema.sql
npx wrangler dev
```

## Test it

```sh
npm test                  # marking, picking, clock, cards, API
npm run typecheck
npm run check:questions   # every question file
npm run test:e2e          # real browsers; first run: npx playwright install chromium webkit
```

## Put it online

The first time, log in with `npx wrangler login`, run `npx wrangler d1 create passportometer`, put the id it prints in `wrangler.jsonc`, then:

```sh
npx wrangler d1 execute passportometer --remote --file worker/schema.sql
```

Every time, give the real address. It's printed on the cards and used in every shared link:

```sh
VITE_SITE_URL=https://your-address npm run deploy
```

## See how it's doing

```
npm run stats
```

Shows visits, games and shares per country, and which missing countries people came from. Only daily totals are stored, nothing about visitors. Add `-- --local` for the local copy.

## Read "This is wrong" reports

```sh
npx wrangler d1 execute passportometer --remote --command "SELECT question_id, typed, COUNT(*) AS times FROM reports GROUP BY 1, 2 ORDER BY times DESC LIMIT 50"
```

## Change things

- Name and tagline: `src/shared/site.ts`, the title in `index.html`, and `name` in `wrangler.jsonc`
- Seconds per question: `QUESTION_MS` in `src/app/countdown.ts`
- Ranks and jokes: `src/shared/ranks.ts`
- Countries and colours: `src/shared/countries.ts`. A country goes live when `ready` is `true` and `public/questions/<code>.json` passes the check.

The Fredoka font is under the Open Font License (`src/assets/fonts/OFL.txt`).
