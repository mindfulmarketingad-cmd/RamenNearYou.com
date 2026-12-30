// Paths that stay real pages. City, state, /find, and other retired directory
// URLs still 301 to /. Individual listing pages live at /{city}/{state}/{slug}
// and are excluded so those original URLs can return.
// Static files (anything with a dot: ads.txt, robots.txt, sitemap.xml, images,
// /data/*.json) and /api, /_next, /data, /images are not caught — Vercel
// applies redirects before the filesystem, so those prefixes have to be
// excluded here.
//
// /blog and hand-written /blog/{slug} posts stay live, as do the restored city
// listicles in lib/restored-city-slugs.json. Other city listicles and all
// /blog/best-pho-restaurants-* listicles still 301 home.
export const KEPT_PAGES = [
  'about',
  'contact',
  'privacy-policy',
  'terms-of-service',
  'disclaimer',
  'affiliate-disclosure',
  'nearme',
  'blog',
  'map',
  'plus',
  '404',
  '_not-found',
] as const

export function listingPagePattern(): string {
  return '[^/]+/[^/]+/[^/]+'
}

export function legacyRedirectSource(): string {
  const kept = KEPT_PAGES.join('|')
  return `/:path((?!(?:${kept})$)(?!map/[^/]+$)(?!plus/[^/]+$)(?!${listingPagePattern()}$)(?!blog/best-ramen-restaurants-(?:(?:(?:birmingham|huntsville))-al|(?:(?:c(?:armichael|ulver-city)|los-angeles|monterey-park|pasadena|santa-monica))-ca|(?:(?:a(?:rvada|spen|urora)|b(?:oulder|r(?:eckenridge|oomfield))|c(?:astle-rock|entennial|olorado-springs)|greeley|lo(?:ngmont|uisville|veland)|thornton|vail))-co|(?:washington)-dc|(?:(?:duluth|marietta))-ga|(?:(?:hilo|ka(?:ilua(?:-kona)?|neohe|polei)|wai(?:anae|pahu)))-hi|(?:(?:arlington-heights|b(?:elleville|loomington)|fairview-heights|gurnee|hi(?:ghland-park|nsdale)|lake-zurich|moline|naperville|o(?:-fallon|swego)|s(?:chaumburg|pringfield|t-charles)|vernon-hills|westmont))-il|(?:(?:columbus|m(?:errillville|i(?:chigan-city|shawaka))|noblesville|plainfield|south-bend|terre-haute|valparaiso))-in|(?:topeka)-ks|(?:(?:auburn-hills|bay-city|commerce-township|holland|kalamazoo|m(?:t-pleasant|uskegon)|novi|o(?:kemos|rion-township)|p(?:lymouth|ortage)|rochester-hills|s(?:outhfield|t(?:-clair-shores|erling-heights))|w(?:arren|est(?:-bloomfield-township|land)|yandotte)|ypsilanti))-mi|(?:(?:brooklyn-park|minneapolis))-mn|(?:b(?:elgrade|illings|ozeman))-mt|(?:(?:ashe(?:boro|ville)|b(?:revard|urlington)|c(?:ary|hapel-hill|ornelius)|g(?:a(?:rner|stonia)|oldsboro|reen(?:sboro|ville))|hendersonville|kernersville|m(?:atthews|o(?:oresville|r(?:ehead-city|ganton)))|r(?:aleigh|ocky-mount)|s(?:a(?:lisbury|nford)|outhern-pines|tatesville)|wi(?:lson|nston-salem)))-nc|(?:(?:las-vegas|north-las-vegas))-nv|(?:(?:albany|long-island-city|rochester))-ny|(?:(?:ardmore|midwest-city|tulsa))-ok|(?:(?:astoria|bend|clackamas|grants-pass|happy-valley|medford|salem|w(?:est-linn|ilsonville)))-or|(?:columbia)-sc|(?:sioux-falls)-sd|(?:(?:brentwood|hermitage|knoxville|m(?:aryville|emphis)|pigeon-forge|s(?:evierville|myrna)))-tn|(?:(?:cypress|spring))-tx|(?:(?:burlington|williston))-vt|(?:(?:b(?:ainbridge-island|laine|othell|urien)|e(?:dmonds|llensburg|verett)|gig-harbor|issaquah|kennewick|l(?:akewood|ynnwood)|m(?:arysville|ercer-island|ill-creek|ountlake-terrace)|oak-harbor|puyallup|richland|s(?:ilverdale|nohomish|pokane-valley)|yelm))-wa)$)(?!blog/(?!best-ramen-restaurants-|best-pho-restaurants-)[^/]+$)(?!(?:api|_next|data|images)(?:/|$))(?!.*\\.).+)`
}
