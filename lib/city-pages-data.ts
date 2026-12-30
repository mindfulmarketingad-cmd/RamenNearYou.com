// SERVER-ONLY. The /find/{city}-{st} city pages that are built, for /search:
// a city search (/search?q=Seattle, WA) names the city in its H1 and points
// to that city's page, the one URL per city that Google indexes. Search
// result URLs stay noindex,follow (vercel.json), so a city never has two
// indexed pages.
import { getFindCityParams, resolveFindCity } from './find-city'
import { getLiveFindSmallCityParams, isRetiredPage } from './retired-pages'
import { isThinFindPage } from './thin-pages'
import { matchModifier } from './find-modifiers'
import { matchNeighborhood } from './neighborhoods'
import { matchPhoCity } from './pho'

/** "seattle|WA" → [path, indexed (1) or not (0)]. Keys match the city keys
 *  /search builds from /data/search-places.json. */
export type CityPages = Record<string, [string, 0 | 1]>

export function computeCityPages(): CityPages {
  const out: CityPages = {}
  const params = new Set([...getFindCityParams().map((p) => p.cityState), ...getLiveFindSmallCityParams()])
  for (const p of params) {
    if (isRetiredPage(`/find/${p}`) || matchModifier(p) || matchNeighborhood(p) || matchPhoCity(p)) continue
    const c = resolveFindCity(p)
    if (!c || !c.known) continue
    const key = `${c.cityName.toLowerCase()}|${c.stateCode}`
    const entry: [string, 0 | 1] = [`/find/${p}`, isThinFindPage(p) ? 0 : 1]
    // Two records for one city name: keep the indexed one.
    if (!out[key] || (entry[1] && !out[key][1])) out[key] = entry
  }
  // Listings filed under "New York City" belong to the New York, NY page.
  if (out['new york|NY']) out['new york city|NY'] = out['new york|NY']
  return out
}
