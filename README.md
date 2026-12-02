# Parker Weather (live web app)

Static site, no build step, no API keys. Files in this folder go in the root of a GitHub Pages repo.

- index.html: the whole app (inline CSS and JS, all CSS scoped under `.pkwx`)
- manifest.webmanifest, apple-touch-icon.png (180), icon-192.png, icon-512.png, favicon-32.png
- .nojekyll: tells GitHub Pages to serve files as is

All paths are relative, so it also works from a project subpath like `https://USER.github.io/REPO/`.

Data, fetched in the browser on load, on Refresh, and every 10 minutes: api.weather.gov (points, forecast, forecastHourly, active alerts), Open-Meteo forecast, Open-Meteo air quality. Radar: Windy embed and the NWS KFTG loop GIF.

iPhone/iPad: open the URL in Safari, Share, Add to Home Screen. It opens full screen.
