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
