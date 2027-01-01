Akash weds Drashti – wedding invitation (Framer site, rebuilt locally)

HOW TO RUN
  python serve.py      -> opens http://localhost:8000
  Use this server for automatic photo swaps during local editing.
  Do not double-click index.html:
  browsers block ES modules from file://, which is what runs the animations.

CHANGE THE BRIDE AND GROOM PHOTOS
  Copy JPG, JPEG, PNG, WebP or AVIF files directly into images/ and refresh.
  The first file alphabetically goes in the featured frame. The next five
  fill the scrolling gallery. Use names like 01.jpg and 02.png to set the order.
  If you add fewer than six, the site repeats them to fill the gallery.
  An empty folder shows the bundled photos.
  To publish the new photos, commit them and push to the Vercel-connected
  branch. The Vercel build reads images/ automatically on each deployment.
  The build creates smaller WebP gallery images and a shareable JPEG preview
  from the first photo. The original uploads stay in images/.

WHAT'S IN HERE
  index.html                  working site: loc1 markup + Framer runtime, wired to local assets
  sites/<id>/*.mjs            Framer runtime + page code (from loc1.zip); gsap / ScrollTrigger
                              rebuilt from npm (gsap 3.12.5) because loc1 didn't include them
  images/                     drop-in bride and groom photos
  assets/site-images/         bundled artwork and default photos
  assets/, s/                 fonts and audio (asset-029.mp3 = main background track)
  index.static-snapshot.html  the original Sitepeel static snapshot (no animations), kept for reference
  styles.css, assets.json, snapshot.json   original snapshot files

ANIMATIONS NOW WORKING
  tap-to-enter cover + music, hero appear (names, temple, mountains, clouds, sun, bells, flag),
  scroll-linked hero parallax, swinging bells, birds, WebGL waving flag, scroll-fill text,
  marquee photo strip, countdown, RSVP/map blocks.

NEEDS INTERNET (not included in either zip)
  - flag texture  images/ea6WAeUsN6PJaauIQhAYB0hyDQ.webp  (loaded from framerusercontent.com)
  - bell chime sounds (h45eKdEQgEZsNQLY8z9lrI3tuY.mp3)
  - map tiles / Leaflet (unpkg + OpenStreetMap), Inter font from Google Fonts
