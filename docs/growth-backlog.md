# Growth backlog

Day 2 (December 9, 2026) is done. The window below is the fresh Search Console export for property `sc-domain:ramennearyou.com`, `dataState=all`: November 11–December 8, 2026 versus October 14–November 10, 2026.

Property totals: last 28 days 1,069 clicks, 140,567 impressions, 0.76% CTR, average position 18.6. Prior 28 days 3,780 clicks, 772,260 impressions, 0.49% CTR, average position 7.9. Most of the impression drop is "best ramen near me" (about 682k impressions at position 6.1 in the prior window, about 37.6k at position 7.3 now) and "ramen near me" (about 100k prior, about 17.6k now). Day 1 retitled city pages for those queries and merged the morning of December 9, so this export cannot show that change. Do not ship another city-title pass.

Each later day should ship one site improvement, one new page, and one content refresh. Take the highest item still open in each group. Do not invent restaurant facts, addresses, hours, reviews, or nutrition numbers. Amazon links use tag `mindfulmar026-20`.

## Done on Day 1

- **Improvement.** City `/find/{city}-{state}` titles and H1s now say "Best Ramen Near Me in {City}, {ST}". Those pages rank for "ramen near me" and "best ramen near me". The old titles never used that wording.
- **New page.** `/blog/how-much-sodium-is-in-instant-ramen`. Figures are from current Maruchan, Nissin, and Nongshim US labels.
- **Refresh.** `/blog/best-low-sodium-instant-ramen`. New title, Shin Ramyun sodium corrected against the current US label, updated December 9, 2026.

## Done on Day 2

- **Improvement.** Brand queries were landing on `http://ramennearyou.com/` instead of the listing. In the November 11–December 8 query+page export, queries containing "momi" on that homepage URL: 1,724 impressions, 244 clicks, position 2.9. The Miami listing did not appear for those queries. Queries containing "chef mak" (with the space): homepage 262 impressions, 47 clicks, position 4.4, versus `/sacramento/california/chef-mak-noodle-house` at 37 impressions, 0 clicks, position 7.9. The homepage now links Momi Ramen (Miami) and Chef Mak Noodle House (Sacramento) with anchors that match those listing titles: "Momi Ramen menu, hours, Miami" and "Chef Mak Noodle House menu, hours, Sacramento". Momi Market (1036 S Miami Ave) is a different restaurant and is not in the directory, so those links do not point "momi market" at Momi Ramen. The homepage stays indexable.
- **New page.** `/blog/ramen-open-now`. "ramen open now" had 518 impressions, 1 click, position 7.9, and "ramen near me open now" had 294 impressions, position 13.3. Those impressions were spread across city pages, the homepage, and `/partners`. `/find/ramen-open-now` itself had about 40 impressions in that query cluster. The guide explains the posted-hours check and links to live city maps. It does not invent who is open.
- **Refresh.** `/blog/best-ramen-for-diabetics`. Page-level: 826 impressions, 11 clicks, 1.33% CTR, position 4.8 (prior window 3,482 impressions, 32 clicks). Query-level on and around that URL, with about 0 clicks: "can diabetics eat ramen noodles" 59 impressions position 3.9, "ramen for diabetics" 56 impressions position 4.7, "are ramen noodles bad for diabetics" 52 impressions position 4.2. New title and a direct answer. Restaurant carbohydrate and sodium figures that were not on a label were removed.

## Site improvements

1. **Title pass on `/comparisons/shoyu-ramen-vs-shio-ramen`.** 778 impressions, 1 click, 0.13% CTR, position 7.8. Nearby queries: "what is shoyu ramen" 133 impressions position 8.4, "shio vs shoyu ramen" 114 impressions position 7.7. Put the comparison in the title and one concrete difference in the description. `/blog/what-are-the-hottest-noodles-in-the-world` is only 304 impressions at position 11.8 in this window, and `/blog/what-is-the-spiciest-noodles-in-the-world` is 69 impressions. Do those after the comparison page, not before.
2. **Restaurant pages that still have impressions and weak click-through.** `/louisville/kentucky/ramen-house-2` (204 impressions, 0.49% CTR, position 10.8) and `/winston-salem/north-carolina/shinjuku-station-revolving-sushi-bar` (135 impressions, 0.74% CTR, position 10.4). Titles are "{Name} - {City}, {State}". Test "{Name} menu, hours, and reviews in {City}" on these two before rolling the template out. `/leavenworth/kansas/noodles-of-asia` fell to 59 impressions, so it is no longer the lead test.
3. **`/find/best-ramen-near-me` is still not the page Google trusts.** 120 impressions, position 22.6. After the Day 1 city-title change has been recrawled, either strengthen that hub or redirect it to `/find` so it stops competing. Do not do this until the city pages have had time to be recrawled.

## New pages

1. **Maruchan less-sodium vs. regular chicken ramen.** Still no dedicated page, but the query collapsed. "maruchan" queries are 4 impressions in this window, and "less sodium" queries are 11. The labels on the sodium guide remain the source (560mg vs 760mg per half packet). Build the comparison only if a later export shows the queries again. No invented taste test.
2. **Half the seasoning packet: a one-page method.** "seasoning packet" is 1 impression in this window. Keep the idea, behind the Maruchan comparison, until the queries return. Use the serving math already on `/blog/how-much-sodium-is-in-instant-ramen`.
3. **Shin Ramyun sodium, bag vs. cup.** "shin ramyun" is 1 impression here. The bag and cup figures are already on the sodium guide (810mg per half bag, 1,200mg per cup). A standalone page waits on demand.
4. **Do not add another halal directory.** "halal ramen near me" is 199 impressions, position 10.3, 5 clicks, and city halal `/find` pages already exist. A hub refresh belongs with site improvements only if a later export shows those city pages are not the URLs receiving the impressions.

## Content refreshes

1. **`/blog/what-are-ramen-noodles-made-of`.** 433 impressions, 1 click, 0.23% CTR, position 13.1. The query is in the slug and the click-through is still near zero. Lead with the ingredients (wheat flour, kansui, oil) in the title and the first paragraph.
2. **`/blog/is-ramen-healthier-than-pasta`.** 273 impressions, 2 clicks, 0.73% CTR, position 5.3. Pair it with `/blog/is-ramen-unhealthy-or-healthy` (195 impressions, 0 clicks, position 11.6).
3. **`/blog/what-are-the-healthiest-noodles-you-can-eat`.** 183 impressions, 2 clicks, 1.09% CTR, position 16.3. Refresh after the noodles-made-of page so the two do not cannibalize.
4. **`/blog/why-do-people-put-eggs-in-ramen`.** 174 impressions, 1 click, 0.57% CTR, position 5.5. A clearer title is the whole job.
5. **Planet Hibachi and Kasabi listings.** `/harrisburg/illinois/planet-hibachi` is 571 impressions, 7 clicks, 1.23% CTR, position 9.6. "planet hibachi harrisburg menu" is 115 impressions, position 10.2. Add a menu section only from what the listing already has. Kasabi (`/canton/illinois/kasabi-canton-japanese-hibachi-sushi-and-ramen`) is 808 impressions, 18 clicks, 2.23% CTR, position 4.1, so it is not the click-through problem to fix first.

## Notes for the next run

- Production deploys from `claude/inspiring-babbage-evp3wo`. Open the daily PR against that branch. A pull request into `main` would drag in the commits `main` is missing, and `main` still has an outdated ads.txt.
- `ads.txt` on the production branch is already `google.com, pub-9332749804326149, DIRECT, f08c47fec0942fa0`. Do not change it.
- GSC page reports still list `http://ramennearyou.com/` for the homepage. Inspection on Day 1 showed Google's canonical is `https://www.ramennearyou.com/`. The edge already 308s http to https and apex to www. Do not remove the homepage from the index to chase brand queries.
