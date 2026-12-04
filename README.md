# Parker Weather (live web app)

Static site, no build step, no API keys. Files in this folder go in the root of a GitHub Pages repo.

- index.html: the whole app (inline CSS and JS, all CSS scoped under `.pkwx`)
- manifest.webmanifest, apple-touch-icon.png (180), icon-192.png, icon-512.png, favicon-32.png
- .nojekyll: tells GitHub Pages to serve files as is

All paths are relative, so it also works from a project subpath like `https://USER.github.io/REPO/`.

Fetched in the browser on load, on Refresh, and every 10 minutes (imagery more often):

- National Weather Service (api.weather.gov): forecast, hourly, alerts, Area Forecast Discussion, airport observations, and the local WFO radar loop (Parker: BOU / KAPA / KFTG; Omaha: OAX / KOMA / KOAX)
- Iowa Environmental Mesonet: hourly liquid precip from the city’s ASOS (KAPA Centennial or KOMA Eppley)
- CoCoRaHS daily gauges near the selected city via RCC ACIS
- Open-Meteo: current conditions, hourly and 10-day forecast, past accumulation (labeled estimated), multi-model comparison, sun/moon, air quality and pollen
- NWS RIDGE2 WMS (opengeo.ncep.noaa.gov, keyless, CORS `*`): default local radar is Super-Res Base Reflectivity for the nearest NEXRAD (KFTG for Parker, KOAX for Omaha), with official scan times and a short loop. Toggles on the same map: base velocity, one-hour precip, storm-total precip, and hydrometeor classification, plus MRMS CONUS precip type and enhanced echo tops. RainViewer remains a composite toggle and fallback. The official NWS site loop GIF and a Windy embed are also tabs.
- NOAA NESDIS STAR GOES-19 (East) stills, animated in the page: GeoColor, visible red (band 2), clean IR, water vapor, and GLM lightning flash extent, for the Colorado (Southern Rockies) and Nebraska (Upper Mississippi Valley) sectors plus CONUS. A mesoscale sector tab appears only when a NESDIS meso domain is centered within 450 miles of the selected city and the latest still was updated in the last three hours (archived/stale domains are hidden).
- NASA GIBS WMTS (keyless, CORS `*`): optional zoomable GOES-19 GeoColor, visible band 2, and clean IR map, looped from the 10-minute time steps that actually return tiles. Max zoom is the official GIBS tile depth (level 7 / 6). RAMMB/CIRA SLIDER tiles were tested and work, but they send no `Access-Control-Allow-Origin`, so they are not used in the page.
- NCEP WPC and SPC: published outlook graphics
- CDOT COtrip public 511 API (`api-511x-co.carsprogram.org`, keyless, CORS `*`, the same GeoJSON the official COtrip map uses): road reports and cameras near Parker. The documented developer API at `data.cotrip.org` needs a free key and is not used.
- Nebraska 511 official GraphQL (`https://new.511.nebraska.gov/api/graphql`, keyless, CORS `*` on GET): winter conditions, incidents, closures, and roadwork near Omaha
- Official CDOT camera stills from the COtrip catalog (and COtrip snapshot stills for cameras that only publish a live video stream) and official NDOT stills from the HighwayCamerasDOT ArcGIS service (`giscat.ne.gov`, CORS-enabled)
- FAA NAS Status and ASWS: public and keyless, but no CORS, so the page links the official FAA status pages for DEN and OMA instead of inventing a delay number

A dash means a source failed or did not report a value. Zero is only shown when the source reported zero.

Locations: Parker, Colorado (default) and Omaha, Nebraska. Switch with the tabs at the top, or open `?loc=omaha` / `?loc=parker`. The last city is remembered in localStorage. Times display in the active city’s zone (MT or CT).

iPhone/iPad: open the URL in Safari, Share, Add to Home Screen. It opens full screen.

## Colorado ski card

The ski card sits below Live radar & satellite and directly above Roads & airport delays. It reads `ski.json` from the site root and sorts resorts by 24-hour snow (missing values last). Compact view shows 6 resorts; **Show all resorts** expands the list. A dash means the source did not report that field. Zero is shown only when the source reported zero.

`scripts/update_ski.py` (Python standard library) fetches official reports and writes `ski.json`. `.github/workflows/ski.yml` runs it at 12:30 and 14:30 UTC (5:30 AM and 7:30 AM MST; 6:30 AM and 8:30 AM MDT) and on `workflow_dispatch`. It commits `ski.json` only when the file changed, with `permissions: contents: write`.

Each resort has a source, source link, fetched-at time, and nulls for missing fields. If a source fails, the previous good values stay in `ski.json` and the resort is marked stale with its age in hours. One failed source does not stop the job.

Sources:

- MtnPowder JSON (CORS `*`): Winter Park `resortId=5`, Steamboat `resortId=6`. The page also live-refreshes those two in the browser.
- MtnPowder all-resorts feed plus the official A-Basin header chip for Arapahoe Basin. Mid-mountain snow is labeled mid-mountain.
- Aspen Snowmass weather dashboard and lift-status feeds for Aspen Mountain, Snowmass, Aspen Highlands, and Buttermilk. Those feeds do not include base depth.
- POWDR agent-friendly snow reports for Copper and Eldora (these can return HTTP 500; the script retries).
- Official HTML snow reports: Wolf Creek, Monarch, Loveland, Granby Ranch, Purgatory, Telluride, Sunlight, Powderhorn, Silverton.
- Ski Cooper publishes its snow report as an image, so the script links the image and leaves the numbers null.
- Vail Resorts (Vail, Breckenridge, Keystone, Beaver Creek, Crested Butte): the script looks for embedded `TerrainStatusFeed` or `snowReportData` JSON. From the development box those pages were blocked (403 or a reservations error page), so those resorts are blank until a runner can read them.
- USDA NRCS SNOTEL daily snow depth via the AWDB report-generator CSV, labeled station snow: 874 Wolf Creek Summit, 602 Loveland Basin, 415 Copper Mountain, plus 335 Berthoud Summit (Winter Park area), 1041 Beaver Ck Village, and 713 Red Mountain Pass (Silverton area).

## Colorado Ski & Roads (separate page)

`ski.html` is a standalone page named **Colorado Ski & Roads**, with its own manifest (`ski.webmanifest`) and mountain icons so it can be shared and added to a home screen on its own. It has no Parker/Omaha framing. A small "Weather" link returns to `index.html`. On the weather page, the ski card is now a compact teaser (top three 24-hour totals) that links to `ski.html`.

- Resort list from `ski.json`: 24h/48h/7-day snow, base, lifts, open/closed, SNOTEL station snow. Filter by region and by pass (Epic, Ikon, Indy, Independent; 2026-27 season). Sort by 24h, 48h, 7-day, base, or name. Search by name.
- Resort detail (`ski.html#resort=winter-park`): snow stats, station snow, source link, and the roads to that resort.
- Roads are matched to each resort's access routes by CDOT milepost from the public COtrip 511 API (`api-511x-co.carsprogram.org`, CORS `*`): chain/traction laws, closures, road reports, and winter driving conditions. Cameras use the CDOT stills on `cocam.carsprogram.org`. Highway signs come from `/signs/map-features`; CDOT publishes each sign message as an animated GIF (message pages alternate with blank pages), so the page shows the sign image rather than transcribed text. Travel times, when a sign carries them, are in that image.
- I-70 mountain corridor summary at the top: chain/traction law, closures, road conditions, and signs near the Eisenhower-Johnson Tunnel, Vail Pass, and Copper Mountain. There is no separate tunnel-status field in these feeds.
- Road data is fetched live in the browser, so no `roads.json` and no extra Action step. The ski workflow is unchanged.

