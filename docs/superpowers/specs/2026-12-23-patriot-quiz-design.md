# Patriot quiz: design

The game is called **Passportometer**, with the line "Are you passport worthy?" (Hassan). The domain is still to be picked and must be easy to swap in.

Items marked **(call)** were decided by Claude, not by Hassan, and are open to change.

## Why

Small, funny nationality games are going viral on X. This is one of those: post it, hope it takes off, enjoy making it either way. The thing that spreads is the result card, so the card matters most and the quiz is how people earn it.

## Goals

- Open the link, see your country, and be on question 1 with one tap. No signup.
- A result people want to post, readable as a small link preview by someone who has never seen the site.
- Good questions for every country, checked against a source.
- Survives a sudden traffic spike at little or no cost.

## Not doing

- No LLM while people play.
- No accounts or leaderboards.
- English interface only at launch. Answers in local spellings are accepted.

## What would make it a failure

- Wrong facts about someone's country.
- Mocking a country instead of the player.
- A boxy, harsh look, or cards that all look the same.

## The game

1. **Landing.** The country comes from the visitor's IP. A closed passport in that country's colours, with a Start button and a small "Not your country?" link that opens a searchable list. If the country can't be detected, the list opens first.
2. **Ten questions.** One per passport page. The player types an answer and presses "Stamp it". One try each, with a Skip link.
   - **15 seconds per question**, chosen by Hassan for the sense of urgency. It also leaves little time to look answers up.
   - The clock starts when the question is fully on screen, not during the page turn. **(call)**
   - It's shown as a ring that drains around the passport stamp spot. It shifts from green through yellow and orange to red. Below 7 seconds it jolts once a second, harder each time. (Hassan)
   - At zero, whatever has been typed is marked as the answer. An empty box counts as wrong. **(call)**
   - The clock keeps running if the player switches tabs or apps. It stops while the right answer is shown. **(call)**
3. **Feedback.** A green tick or coral cross stamp lands on the page. A wrong answer shows the right one for 5 seconds, then moves on. (Hassan) Each answer has a small "This is wrong" link.
4. **Verdict.** The passport opens flat and a large round stamp slams down with the rank and score.
5. **Share or go again.** A replay avoids questions already seen on that device until the pool runs out.

Each game draws 3 easy, 4 medium and 3 hard questions. About 2 are history. The other 8 are spread over food, sport, music and film, places, famous people, and everyday life and slang.

### Ranks **(call, except 0 and 10)**

| Score | Rank | Score | Rank |
|---|---|---|---|
| 0 | Traitor | 6 | Resident |
| 1 | Flight risk | 7 | Local |
| 2 | Suspicious | 8 | Citizen |
| 3 | Tourist | 9 | National treasure |
| 4 | Exchange student | 10 | True patriot |
| 5 | Visa pending | | |

Every score has a one-line joke on the card ("Holder asked the officer for directions"). Famous countries get their own jokes. The rest share a general set.

## Look

Chosen direction: "The passport", in `.superpowers/brainstorm/57713-1798037003/content/border-soft.html`, option 2.

- Round shapes throughout, no hard corners, soft tints, rounded lettering (Fredoka in the mockup).
- Each country has a background tint and an accent, both taken from its flag, plus a dark shade for text that stays readable on the tint. Famous countries' colours are set by hand.
- Motion: page turns between questions, stamps that land with a small bounce, one big stamp at the end. People who have reduced motion turned on get simple fades.
- Designed for phones first.

## Sharing

- **Wide card, 1200x630.** Made in advance for every country and score (about 2,150 images). Used as the link preview.
- **Tall card, 1080x1920.** Drawn in the browser when needed, for stories.
- Cards show flag, country, score, rank, joke and site address. Never questions or answers.
- **Phone:** Share opens the phone's share menu with the image attached.
- **Desktop:** post to X, download, copy image, copy link. X's post link can't attach an image, so the link preview does that job.
- Each result has a link such as `/pk/3`. Opening it shows that result briefly, then invites the visitor to play for their own country.
- Results aren't verified, so someone could edit the link to claim 10/10. Accepted for a joke game. **(call)**

## Questions

| | Countries | Questions each |
|---|---|---|
| Famous | about 40 | at least 100 |
| Everyone else | about 155 | at least 30 |

About 8,650 in total. They are written once with Claude and shipped as one plain file per country.

Each question stores: id, text, main answer, accepted answers, look-alike answers to reject, subject, difficulty, source page, and check status.

**Pipeline**

1. Draft in batches per country, with more than needed so rejects don't leave gaps.
2. A separate pass opens the source page and confirms it supports the answer. Unsupported questions are dropped.
3. Automatic checks: no duplicates, enough of each difficulty and subject, no question that gives away its own answer, short answers only. Questions must be readable in about 4 seconds (roughly 15 words) and answers quick to type on a phone (roughly 15 characters).
4. Borderline questions go on a short list for Hassan.

A country goes live only when it meets its minimum. Famous countries come first, and the site can launch with those. Visitors from a country that isn't ready are told so and can pick another.

**Left out:** disputed borders, live conflicts, jokes about atrocities or religion, facts likely to change (current office holders, records, populations).

**Which places count (call):** UN members and observers, plus Taiwan and Kosovo. Visitors from other territories get the country list with nothing preselected.

## Marking answers

1. Ignore capitals, accents, punctuation, extra spaces and a leading "the".
2. Accept an exact match with any accepted answer. These include nicknames, surnames, older names and local spellings.
3. Otherwise allow small typos: none up to 3 letters, one for 4 to 7, two for 8 or more.
4. Never allow typos in numbers or years.
5. Never accept a listed look-alike, so "Iran" can't pass for "Iraq".

Marking happens in the browser, so answers can be found by anyone who digs. Accepted, as above.

## How it's built

Approaches considered for the questions:

- **A. Automatic from Wikidata.** Cheap and covers everywhere, but the questions are dull.
- **B. Written once by an LLM and checked, for every country.** Better questions, more work up front. **Chosen by Hassan**, with bigger pools for famous countries.
- **C. B for about 40 countries, A for the rest.** Less work, weaker for smaller countries.

Technical choices **(call)**:

- TypeScript, built with Vite into static files.
- Cloudflare for hosting, with one small Worker that supplies the visitor's country and receives "This is wrong" reports.
- Result pages such as `/pk/3` are made in advance as plain files with their preview tags. Plain files are free and unlimited on Cloudflare; Worker requests are capped at 100,000 a day on the free plan. Past that cap, visitors pick their country from the list.
- Reports store the question id and the typed answer. No IP address or other personal data.
- Tests cover answer marking, the timer, question picking and the question files. Final checks happen on a real phone and with a real X link preview.

## Build order

1. The full game with one country, Pakistan, including both cards.
2. Put it online and test a real shared link.
3. The question pipeline, then the famous countries.
4. Launch on X.
5. The remaining countries.

## Left to the builder

Exact animation timing, final font, passport cover details, wording of small interface text, and the full list of famous countries (to be shown to Hassan before writing starts).
