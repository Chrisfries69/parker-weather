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


### ski.html v3 additions (pw8)

All six additions are fetched live in the browser from free, keyless sources with CORS `*`. `scripts/update_ski.py` and `.github/workflows/ski.yml` are unchanged (still twice each morning, `ski.json` only).

- **Powder alert banner** above the resort list. Shown when any resort reports 24h snow of 6" or more (`ski.json`), or when the NWS 72-hour snowfall forecast is 12" or more. Hidden when neither applies.
- **72-hour snow forecast**: NWS `api.weather.gov/gridpoints/{office}/{x},{y}` `snowfallAmount` (mm, converted to inches) at a summit/upper-mountain point for each resort. Split into day/night periods at 6 AM and 6 PM MT (Overnight / Today / Tonight / weekday); the first and last periods are partial, and the periods add up to the 72-hour total. The list shows a "72h forecast" chip. Detail shows the breakdown plus an Open-Meteo comparison at the summit elevation (one batched request for all 24 resorts). NWS grid cells are 2.5 km and their model terrain is often lower than the summit; the detail footnote shows the grid elevation.
- **Avalanche danger**: avalanche.org public map layer `api.avalanche.org/v2/public/products/map-layer/CAIC` (danger + standard color), matched to each resort by point-in-polygon on the summit point, with a stored fallback area id for resorts right on an edge (Granby Ranch, Beaver Creek). Elevation bands (above/near/below treeline) for today and tomorrow and the bottom line come from `api.avalanche.org/v2/public/products?avalanche_center_id=CAIC&limit=8`. Links to https://avalanche.state.co.us/forecasts. Includes a backcountry disclaimer.
- **Summit weather and wind**: Open-Meteo hourly at the summit elevation: temperature, apparent temperature (feels like, includes wind chill), wind, gusts, and max gust over the next 12 hours. The wind-hold-risk flag is a labeled estimate, not resort-reported: max 12-hour gust of 40 mph or more = elevated, 50 mph or more = high.
- **I-70 travel times**: the public COtrip 511 API has no travel-time data (`/custom/map-features?type=travelTimes` returns no features; other travel-time paths return only `{"healthy":true}`), so no travel-time numbers are shown. The I-70 section shows the GoI70 (I-70 Coalition) weekend travel forecast from `goi70.com/wp-json/wp/v2/pages?slug=travel` (CORS allowed), plus typical guidance labeled as general guidance, citing CDOT's I-70 ski-traffic page.
- **Resort webcams**: still images published on the resort's own webcam page are embedded for Arapahoe Basin, Copper, Eldora, Loveland, Aspen Snowmass (Roundshot), Sunlight, Powderhorn, and Telluride. Images lazy-load, and a still that fails to load is hidden. Other resorts (Winter Park, Steamboat, Vail, Beaver Creek, Breckenridge, Keystone, Crested Butte, Granby Ranch, Monarch, Ski Cooper, Purgatory, Wolf Creek, Silverton) link to the official webcam page.
- Performance: the extra data loads after the resort list renders. The 24 NWS gridpoints load 4 at a time (about 11-13 KB gzip each). Avalanche, Open-Meteo, and GoI70 are single small requests.


### ski.html incident map (pw10)

A Leaflet map (OpenStreetMap tiles) sits under the I-70 corridor summary and plots the COtrip events the page already fetches (closures, chain/traction laws, road reports, winter driving conditions), plus construction and planned-event layers when COtrip publishes any. Each event uses the start and end lat/lon from `eventReport.location`, not the full MultiLineString geometry (the winter-driving feed is several megabytes because of those lines). The default view is mountain corridors (I-70, US 6/24/40/50/160/285/550, CO 9 and other resort access routes), with an All Colorado option. Clicking a row in the list, or a report in the I-70 summary, centers the map and opens a popup with description, route/milepost, start time, and last update in Mountain Time.

Additional sources, all free, keyless, and CORS-enabled:

- **NWS winter/travel alerts** from `api.weather.gov/alerts/active?area=CO` (plotted when the alert includes a polygon).
- **CDOT RWIS road weather stations** from `api-511x-co.carsprogram.org/rwis/map-features` (about 200 KB). Loaded only when the "Road weather stations" toggle is turned on.

Waze reports that appear in COtrip, the keyed `data.cotrip.org` developer API, the empty/no-CORS ArcGIS CoTrip_Alerts layer, and a separate CAIC highway-closure feed were researched and not used (see the change report).

### ski.html incident filters (pw11)

The incident map and list share filters that apply to both:

- **Type chips** (closure, crash, chain/traction, incident, construction, road conditions, NWS alert) with a count in the current scope after the route, search, and time filters. Each chip toggles that type on or off. All types start on.
- **Route** dropdown: All routes, then corridors that currently have a report (I-70, US 40, US 6, CO 9, US 285, and others), with counts.
- The existing **Mountain corridors / All Colorado** toggle is unchanged.
- Optional **search** (title, detail, route) and **updated in the last 1/6/12/24/48 hours**.
- The count line reads **N of M shown** when any of those filters is active. **Reset filters** clears type, route, search, and time (not the mountain/statewide or road-weather toggles).
- Choices are stored in `localStorage` (`ski-inc-filters`) and in URL query params (`inc_scope`, `inc_types`, `inc_route`, `inc_q`, `inc_hours`, `inc_rwis`). The URL wins over storage. Default values are omitted from the URL.

## roadtrip (separate page)

Each page has the same top links for Weather, Ski, roadtrip, and RV planner.

The roadtrip page lives at `roadtrip/index.html` and is served at `/roadtrip/`. `roadtrip.html` redirects there and keeps the query string, so older shared links such as `roadtrip.html?from=Omaha,%20NE&to=Parker,%20CO&stops=2` still open the planner. The default trip is Omaha, NE to Parker, CO via I-80 W, I-76 W, and E-470 S. A Home base setting is saved in `localStorage` and can be set with a `home=` URL param. The Home base field placeholder is Parker, CO. Home buttons fill the starting or ending address. When no trip is loaded, the starting address uses home base. Trip details live in a `TRIPS` config object in the page, so another trip can be added later and opened with `roadtrip/?trip=id`.

The planner vehicle choices are the 2021 GMC Sierra 3500HD AT4 Duramax, the 2022 GMC Yukon AT4 6.2L, and Pulling with RV: Keystone Fuzion 379 fifth wheel. Each choice shows an editable MPG assumption: 13.9 from Fuelly for the Sierra, EPA 16 combined for the Yukon, and an owner-reported 9 MPG towing estimate for the Fuzion. Boat towing MPG stays blank until the user enters it. The page shows estimated gallons for the trip as distance divided by that MPG. Fuel type defaults to diesel for the Sierra and the RV, and gasoline for the Yukon, and the user can change it. Suggested fuel stops come from OpenStreetMap `amenity=fuel` stations along the route. Stations with missing fuel tags are labeled as unconfirmed. Diesel and towing suggestions prefer truck-friendly or travel-center tags when OpenStreetMap has them. Spacing uses the editable MPG and tank-size assumptions. The vehicle is saved in `localStorage` and in the `vehicle=` URL param (`sierra`, `yukon`, or `rv`). Fuel type is saved in `fuel=`.

The page also shows grades of 6% or more and runaway truck ramps from OpenStreetMap, plus live COtrip traction and chain-law status. High-wind and high-profile notes use the NWS gust forecast and Nebraska 511 or COtrip reports and signs. The default route does not enter Wyoming, so WYDOT is not queried. Pulling with RV mode lists OpenStreetMap campgrounds, dump stations, and propane. Clearance, weigh stations, and rest areas come from OpenStreetMap, and rig height stays blank until the user enters it. Weigh-station rules for private RVs vary by state. Trip fuel cost uses trip gallons times a user-entered price. EIA weekly regional prices are linked, but this page cannot read them because the EIA API requires a key and the public pages block browser requests. The arrive-before-dark table compares each stop and the destination ETA with an Open-Meteo sunset for that location. The pre-trip checklist adds fifth-wheel checks in towing mode: kingpin seated and jaws locked with a pull test, hitch handle and safety pin, breakaway cable, 7-pin cord, tailgate cleared, landing gear raised, lights, brakes, and tire pressure. Those checks stay in `localStorage`. Trailer length defaults to an editable 40 ft. Combined length and rig height stay blank until entered. **Plan as an RV trip** opens the RV planner with the current origin, destination, and stops.

## RV planner (separate page)

The multi-day RV planner lives at `rv-planner/index.html` and is served at `/rv-planner/`. It keeps roadtrip as the point-to-point drive page. The RV planner loads the same shared roadtrip script and styles from `shared/roadtrip-app.js` and `shared/roadtrip.css`, then tailors them for towing the 40 ft Fuzion 379 fifth wheel: diesel truck-stop fuel suggestions, food-stop parking notes, high-profile wind warnings, clearance checks from rig height and combined length, towing MPG and cruise speed, and Live Drive Mode’s next RV-friendly stop. Wyoming highway sign messages are not available from a public keyless feed, so the signs section links the official WYDOT 511 map and does not invent sign text. The planner splits a route into driving days using editable max miles, max hours, and towing cruise assumptions, and lets the user pick an overnight campground for each night. Campgrounds come from OpenStreetMap `camp_site` and `caravan_site` tags. Recreation.gov RIDB campsite attributes load only when a free RIDB API key is saved on the device. Missing length, pull-through, hookup, dump, access, and ownership fields are labeled Unknown. Rest areas reuse OpenStreetMap `highway=rest_area` data and an editable spacing assumption. Trips save in `localStorage` and in the URL. Vehicle, cruise, trailer length, combined length, rig height, and home base are shared with roadtrip through `localStorage`. Home base can also be set with `home=`. When no trip is loaded, the origin uses home base. Home buttons fill the origin or destination. KOA locations near the route come from OpenStreetMap `brand=KOA` or name tags and from confirmed koa.com pages, with pull-through, max length, and 50 amp marked Unknown when those sources do not say. A KOA campground filter is available. Favorites are saved in `localStorage` and the `fav=` URL param. The list starts with West Omaha / NE Lincoln KOA Holiday at 14601 Highway 6, Gretna, NE 68028, and Big Mac Campground at 291 Shoreline Rd, Lemoyne, NE 69146, inside Lake McConaughy State Recreation Area. Big Mac is a private campground. Its reservation page is linked separately from the Nebraska Game and Parks Lake McConaughy page. When a destination or stop is near a favorite, or the route passes near Ogallala on I-80, that favorite is suggested first for the overnight.

The browser fetches live data on load, on Refresh, and every 10 minutes:

- National Weather Service (`api.weather.gov`): active alerts, current/hourly temps, wind, gusts, and wind chill at Omaha, Lincoln, York, Kearney, North Platte, Ogallala, Sterling, Fort Morgan, and Parker
- NWS RIDGE2 radar loops for KOAX and KFTG, cache-busted on refresh
- Nebraska 511 GraphQL (`new.511.nebraska.gov`) and NDOT camera stills (`giscat.ne.gov`) for I-80 / Nebraska I-76, plus live `electronicSigns` messages and sign images when Nebraska publishes them
- CDOT COtrip public 511 API (`api-511x-co.carsprogram.org`) for I-76, E-470, and CO 83, corridor camera stills, and `/signs/map-features` highway sign images
- Open-Meteo for Parker sunset, used with the departure-time ETA table

If a feed fails, the page says so and keeps the official map links. Checklist ticks and the last departure preset stay in `localStorage`.

The planner defaults to city-level `Omaha, NE` and `Parker, CO`, with 2 stops (`Love's North Platte` and `Love's Brush`). Change the stop count from 1 to 5, or enter other start and end addresses. `?from=<address>&to=<address>&stops=<n>&vehicle=<sierra|yukon|rv>` fills the planner and routes on load. If the start is in the Omaha metro and the end is in the Parker/Denver metro, the curated corridor stops, cameras, and 511/COtrip reports stay on. Other routes get evenly spaced stops with map searches for gas and dog parks. Address lookup uses Nominatim, with Open-Meteo as a fallback, and driving distance uses the public OSRM router.

Food / special stops such as a restaurant, diner, drive-thru, or coffee shop can be added in the planner. On the Omaha–Parker corridor, Runza quick-add chips use stored coordinates. Typed food spots geocode with Nominatim. Food stops are inserted in route order, marked with a Food Stop badge, added to the diagram, maps links, and ETAs at about 25 minutes each, and saved in `localStorage` plus repeatable `via=` URL params. **Copy trip link** copies the current shareable URL.

The page also shows a Leaflet incident map overview with layer filters, a clickable incident list, planned stops, cameras, and highway signs. **Live Drive Mode** uses the browser GPS on the device to plot a moving location marker, next stop, miles left, and speed, and refreshes live road data every 5 minutes while it is on. Location is not sent to a server. Live Nebraska 511 and COtrip winter road-surface reports are drawn as color-coded lines on that map, and a route strip summarizes pavement from Omaha through Parker. Nebraska 511 blocks embedded maps, and the COtrip map page does not present a usable corridor map inside an iframe, so the overview links out to the official maps instead of showing a blank frame. **Live highway signs** lists active Nebraska 511 I-80 boards and CDOT I-76 / E-470 boards. If a feed has no active corridor signs, the section says so instead of leaving a blank panel.

### ski.html incident road geometry (pw12)

On the incident map, a report that covers a stretch of road is now drawn along the actual road instead of as a straight line between its start and end points. The shape comes from the COtrip event feature's own `geometry` (`LineString` or `MultiLineString`, both directions when COtrip provides them), which the page already downloads with the event feeds, so there is no extra request and no third-party routing service. Geometry is converted to `[lat, lon]` paths, rounded to 5 decimals, and simplified with Douglas-Peucker (about 11 m tolerance). It is drawn as a thick line in the incident-type color with a wider semi-transparent halo of the same color, and it opens the same popup when clicked. Multi-point reports no longer also get a pin at the midpoint. If COtrip provides no road shape for a stretch, the old straight line is drawn dashed. Single-point reports stay pins. Filters, list clicks, NWS alert polygons, and the RWIS toggle are unchanged.
