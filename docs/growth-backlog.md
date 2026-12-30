# Growth backlog

Day 1 (December 9, 2026) is done. Search Console window used below: September 8–December 8, 2026, property `sc-domain:ramennearyou.com`.

Each later day should ship one site improvement, one new page, and one content refresh. Take the highest item still open in each group. Do not invent restaurant facts, addresses, hours, or reviews. Amazon links use tag `mindfulmar026-20`.

## Done on Day 1

- **Improvement.** City `/find/{city}-{state}` titles and H1s now say "Best Ramen Near Me in {City}, {ST}". Those pages rank for "ramen near me" (280,061 impressions, position 8.0, 0.41% CTR) and "best ramen near me" (366,190 impressions, position 5.5, 0.035% CTR) and the old titles never used that wording. Marietta alone: 10,867 impressions, 0.21% CTR, position 8.3.
- **New page.** `/blog/how-much-sodium-is-in-instant-ramen`. The low-sodium roundup was catching "how much sodium is in …" queries without a label table. Figures are from current Maruchan, Nissin, and Nongshim US labels.
- **Refresh.** `/blog/best-low-sodium-instant-ramen` (10,822 impressions, 1.48% CTR, position 6.7). New title, fixed Shin Ramyun sodium against the current US label, light-theme styles, separate Amazon links per product, updated December 9, 2026.

## Site improvements

1. **Send brand queries to the listing, not the homepage.** `http://ramennearyou.com/` is still the URL Google reports for the homepage (38,010 impressions, 1,752 clicks, position 11.7). URL Inspection already canonicalizes it to `https://www.ramennearyou.com/`, so this is not a missing redirect. The waste is queries that should land on a listing: "momi market" (2,914 impressions, position 2.9), "momi ramen" (1,544, position 2.5), and "chef mak noodle house" (700 impressions on the homepage vs. the Sacramento listing). Add prominent internal links from the homepage modules that mention those shops, and give the listing pages titles that match the brand query ("Chef Mak Noodle House menu, hours, Sacramento").
2. **Title pass on the other high-impression, sub-1% CTR templates.** Same pattern as Day 1, different templates: `/blog/what-are-the-hottest-noodles-in-the-world` (10,768 impressions, 0.11% CTR, position 8.3), `/blog/what-is-the-spiciest-noodles-in-the-world` (7,035 impressions, 0.18% CTR, position 7.5), and `/comparisons/shoyu-ramen-vs-shio-ramen` (10,509 impressions, 0.11% CTR, position 8.0). Put the query in the title and a specific number or difference in the meta description.
3. **Restaurant pages with impressions and almost no clicks.** `/leavenworth/kansas/noodles-of-asia` (6,339 impressions, 0.79% CTR, position 7.0), `/winston-salem/north-carolina/shinjuku-station-revolving-sushi-bar` (6,139 impressions, 0.26% CTR, position 7.6), `/louisville/kentucky/ramen-house-2` (5,038 impressions, 0.67% CTR, position 8.2). Titles are "{Name} - {City}, {State}". Test "{Name} menu, hours, and reviews in {City}" on these three before rolling the template out.
4. **`/find/best-ramen-near-me` is not the page Google trusts.** It shows up around positions 40–80. After the Day 1 city-title change has been recrawled, either strengthen that hub (how to use the city pages, broth filters, open-now) or redirect it to `/find` so it stops competing.

## New pages

1. **Maruchan less-sodium vs. regular chicken ramen.** The less-sodium chicken label is 560mg per half packet versus 760mg for regular (Maruchan, December 2026). People searching "low sodium maruchan" and "25% less sodium ramen" do not have a page. Keep it to the two published labels plus a link to the 390–860mg ranking. No invented taste test.
2. **Half the seasoning packet: a one-page method.** Queries already hitting the roundup at position ~3 with a single impression each ("how much sodium in ramen noodles without the seasoning packet", "lowest sodium instant noodles"). A short, specific how-to with the Maruchan and Shin serving math, linked from the sodium guide.
3. **Shin Ramyun sodium, bag vs. cup.** Current US labels: 810mg per half bag (1,620mg per bag) and 1,200mg per cup. The old 1,790mg figure is still in older articles and in search. One page that shows both labels and links to Soon Veggie (860mg) as the step-down.
4. **Ramen open now, as a guide rather than another city list.** "ramen near me open now" has 2,911 impressions at position 11.5. `/find/ramen-open-now` exists. Add a short guide only if that URL's query report shows the impressions are not already on it: how the open-now filter uses posted hours, and links to the city pages that already rank.

## Content refreshes

1. **`/blog/best-ramen-for-diabetics`.** 12,308 impressions, 125 clicks, 1.02% CTR, position 5.2. Largest remaining click gap on a single URL. Rewrite the title and description around "is ramen ok for diabetics" and add a direct answer plus FAQ. Do not invent medical advice or restaurant nutrition.
2. **`/blog/what-are-ramen-noodles-made-of`.** 11,317 impressions, 22 clicks, 0.19% CTR, position 8.8. The query is in the slug and the click-through is still near zero, so the title and the first paragraph are the problem. Lead with the ingredients (wheat flour, kansui, oil) in the title.
3. **`/blog/is-ramen-healthier-than-pasta`.** 4,415 impressions, 0.79% CTR, position 5.7. Pair the refresh with `/blog/is-ramen-unhealthy-or-healthy`, which has the query "is ramen healthy" at 3,087 impressions, 0.03% CTR, position 8.7.
4. **`/blog/what-are-the-healthiest-noodles-you-can-eat`.** 3,181 impressions, 0.66% CTR, position 9.3. Refresh after the noodles-made-of page so the two do not cannibalize.
5. **`/blog/why-do-people-put-eggs-in-ramen`.** 2,428 impressions, 0.49% CTR, position 5.3. Position is already page one. A clearer title ("Why ramen is served with an egg") is the whole job.
6. **Planet Hibachi and Kasabi listings.** `/harrisburg/illinois/planet-hibachi` (9,156 impressions, position 5.1, CTR 5.8% — already healthy) and menu queries ("planet hibachi harrisburg menu", 1,049 impressions, position 7.1, CTR 3.0%). Add a menu section only from what the listing already has. Kasabi (`/canton/illinois/kasabi-canton-japanese-hibachi-sushi-and-ramen`, position 3.7) is a candidate the day after, not before the CTR disasters above.

## Notes for the next run

- Production deploys from `claude/inspiring-babbage-evp3wo`, which is 582 commits ahead of `main`. Day 1 branched from that production commit. A pull request into `main` would also contain those 582 commits, so open the daily PR against the production branch.
- `ads.txt` on that branch is already `google.com, pub-9332749804326149, DIRECT, f08c47fec0942fa0`, and AdSense units are already in the layout. Do not "fix" ads.txt back to the old publisher id that is still on `main`.
- GSC page reports still list `http://ramennearyou.com/` for the homepage. Inspection shows Google's canonical is `https://www.ramennearyou.com/`. The edge already 308s http → https and apex → www.
