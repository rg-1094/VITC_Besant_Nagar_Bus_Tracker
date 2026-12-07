# Bus Tracker 3D

A locally hosted GPS tracker migrated from the supplied `myhtml.html`. MapLibre draws a real OpenStreetMap-derived basemap; a Three.js custom layer draws a metre-sized bus at the reported GPS position. The original Google Maps marker implementation is replaced because MapLibre's custom WebGL layer allows the map and geometry to share one camera without extracting Google tiles. The original two JTrack endpoints and their query parameters remain in the local server.

## Features

- Live JTrack position polling, expiry checks, stale-data status and a compact vehicle HUD.
- A local, procedural Three.js bus with front and rear API-supplied registration plates.
- Real geographic map tiles, upright locality markers and a green GPS-history trail.
- Follow mode, 360° drag orbit, keyboard navigation and smooth recentering.
- Solar-based sky and lighting, automatic headlamps and adjustable graphics quality.

## Technology stack

- JavaScript, Vite and Node.js with Express.
- MapLibre GL JS, Three.js and OpenFreeMap/OpenStreetMap map data.
- SunCalc for solar position; Luxon for timestamp handling.
- Node's test runner and Playwright for automated checks.

## Quick start

Requires Node.js 20 or newer, npm, a WebGL-capable browser and internet access.

1. In the project directory, create `.env.local` from `.env.example` and add your own JTrack values. On macOS or Linux:

   ```sh
   cp .env.example .env.local
   ```

   On Windows Command Prompt, use `copy .env.example .env.local` instead. Edit `.env.local` in a text editor; never commit or share it. **The GitHub-ready archive intentionally contains no private configuration.**
2. Install dependencies and start the development server:

   ```sh
   npm install
   npm run dev
   ```

3. Open the Vite URL printed in the terminal (normally http://localhost:5173).

`TRACKING_VEHICLE_ID` is the internal ID passed as `vehicle_number` to the tracking-details API and as `vehicle_id` to the vehicle API; it is never used as a plate number. The API-returned `vehicle_number` is used instead.

To build and run the production build through the local proxy:

```sh
npm run build
npm start
```

Then open http://localhost:3001. Rebuild after source changes. Both dev and production servers listen on the network for preview compatibility and have **no authentication**. Anyone who can reach the server can see the vehicle location and call the proxy. Use a trusted private network / firewall, never expose the server to the public internet, and add authentication and access controls before any shared deployment. The credentials remain server-side but a public proxy would still disclose tracking information. No Google key is required. The previously embedded Google browser key is not used; restrict or revoke it as appropriate.

## Security and publishing

Tracking credentials are read by the local Node proxy from environment variables or `.env.local`; they are not needed in frontend source. `.gitignore` excludes private environment files. The application servers have no authentication: do not expose them publicly without adding appropriate access controls.

Before pushing, review the files with `git status` and a secret scanner. If a credential was ever committed or otherwise exposed, **rotate or revoke it with the provider**; removing a file from the latest commit does not remove it from Git history. An earlier development archive may contain your original `.env.local`; do not publish that archive. The original uploaded HTML also contained credentials and should not be committed. This GitHub-ready archive does not include either of them. Confirm that you have permission to redistribute the API-supplied reference image before publishing it.

## Configuration

- `TRACKING_API_KEY`, `TRACKING_USER_ID`, `TRACKING_VEHICLE_ID`, `TRACKING_MAP_API`: original configuration.
- `POLL_INTERVAL_MS`: default 5000, limited to 1000–300000 ms. The next poll is scheduled after the previous one completes, so slow requests do not overlap.
- `TRACKING_TIMEZONE`: IANA time zone of upstream timestamps without offsets. Defaults to `Asia/Kolkata`; change if your upstream account uses another zone. The original parsed such timestamps in the browser's local zone. ISO timestamps with explicit offsets retain their offsets.
- `PORT`: production/API port, default 3001. Vite's development proxy is configured for 3001; if you change it, also change `vite.config.js`.
- `GEOCODER_USER_AGENT`: optional identifying User-Agent for Nominatim. For sustained use, provide real contact information and comply with https://operations.osmfoundation.org/policies/nominatim/ or configure an appropriate geocoding service. The current integration is intended for limited personal use.

Internet is required for JTrack, OpenFreeMap's vector map/style/fonts and OpenStreetMap Nominatim reverse geocoding. The core JS, map renderer, 3D library and procedural 3D bus are installed locally via npm; they do not come from a CDN at runtime. See OpenFreeMap terms and attribution: https://openfreemap.org/ . Map attribution is displayed by the map. Nominatim address information is © OpenStreetMap contributors. The app does not support offline map caching.

## Operation

- Initially the camera follows the bus; drag over the map for free orbit, scroll to zoom. In free mode, focus the map and use arrow keys to pan and Shift + Up/Down to change altitude through zoom. Click **RECENTRE** or focus the map and press **R** to smoothly resume following.
- The first valid fix has no reliable direction. The camera initially assumes north, and the heading display explicitly says direction is pending. Once two fixes differ by at least 4 m, the heading is calculated from them. Stationary jitter doesn't rotate the bus. A jump of more than 2 km starts a separate trail segment and is flagged; positions are not road-matched or fabricated.
- The green trail contains actual valid GPS samples recorded **only during this browser session**. A refresh or closing the page resets it. The line connects samples, not the actual driven path between samples. There is no invented future route.
- The dashboard says stale if the last GPS timestamp cannot be parsed, is older than two minutes, is implausibly in the future, or the connection fails. The last good position is retained. Expiry stops polling and is checked again by the proxy before a vehicle request. Missing/invalid coordinates do not create a bus. The app does not treat a successful HTTP response alone as a live GPS fix.
- A reverse-geocoded locality name is cached by geographic area. An upright 3D pin is added only when Nominatim returns a named feature with matching locality name and coordinates. Reverse geocoding may be unavailable or imprecise. To add verified places, edit `public/locations.json`: use a JSON array of objects with `name` and `coordinates: [longitude, latitude]`. Only add positions from a source you trust. The initial three are OpenStreetMap features: [Kottivakkam bus stop on ECR](https://www.openstreetmap.org/node/1457114942), [Kelambakkam town](https://www.openstreetmap.org/node/297473137), and [Pudupakkam suburb](https://www.openstreetmap.org/node/335757346), looked up with Nominatim. Their point positions are representative OSM features, not precise boundaries. Distant pins are outside the view until you zoom out or travel near them.
- Day/night uses SunCalc's solar elevation at the actual fix. The sky and lights are recalculated approximately once a minute. Low / Medium / High changes the maximum device pixel ratio (1, 1.5, 2); shadows and post-processing are disabled.

## Vehicle appearance and known limitations

The supplied API returned a **very small top-down yellow-and-blue icon**, saved as `public/vehicle-reference.png`. It cannot reveal the real front, rear, side livery, doors or wheel details. The included lightweight procedural Three.js bus therefore uses the observable palette, but its side detailing and proportions are an approximation, not an exact reconstruction. Adjust the palette in `src/bus/busModel.js` or replace the model when clear photos or a licensed GLB are available. It is generated from local geometry rather than loaded from a GLB. Front and rear plate meshes use a shared texture populated from the actual API registration.

MapLibre renders its basemap separately from Three.js: the headlamps use emissive geometry plus a translucent, bus-attached ground footprint to suggest illumination; they do **not** physically light the map's own pixels. The environment is stylised rather than a photorealistic driving simulation. High map pitch is experimental in MapLibre and distant tiles can show horizon artifacts, and the visual result depends on provider coverage. The map is 2D geography, not 3D terrain or buildings. The pin label is a billboard with a screen-space offset rather than a perspective-accurate annotation at the physical pin head. Location history is not persistent. Follow framing depends on browser viewport and map detail.

The live endpoints and current reference image were reachable during development, and live stationary data was displayed. A real moving vehicle, an actual expired link, prolonged operation, GPU performance on the specified Intel hardware, and visual behaviour across all browsers have not been verified. The injected tests described below exercise simulated conditions, not proof of movement from a real bus. The project is a working migration with these limitations, not a claim of photorealism or full acceptance of every requested feature.

## Validation

```sh
npm test
npm run build
```

`npm test` runs coordinate, bearing, interpolation, noise/jump, solar and mocked proxy tests including expiry and upstream failures. Optional browser tests require Chromium and internet for the map; start `npm run dev` in one terminal, then:

```sh
npx playwright install chromium
npm run test:browser
```

The browser scenarios use explicitly mocked test-only positions and responses; the application itself never substitutes simulated GPS. They cover a movement/heading change, a network failure, expiry/poll stop, keyboard free mode, altitude, recentering and resizing. The live service is separate from those tests. Check browser system-library requirements if Chromium fails to launch.

## Screenshots

Add screenshots after ensuring they contain no real registration numbers, GPS coordinates, credentials or other private data.

- **Follow mode:** screenshot placeholder.
- **Free camera and surroundings:** screenshot placeholder.
- **Night environment:** screenshot placeholder.

## Project layout

```text
BusTracker-GitHub/
├── index.html                  # Application entry point
├── package.json                # Scripts and dependencies
├── package-lock.json           # Locked dependency versions
├── vite.config.js              # Development server and API proxy
├── .env.example                # Non-secret configuration template
├── .gitignore
├── README.md
├── public/
│   ├── locations.json          # Verified landmark coordinates
│   └── vehicle-reference.png   # Original small API-supplied icon
├── server/
│   └── api.js                  # JTrack proxy and reverse-geocoding cache
├── src/
│   ├── main.js                 # Application coordination
│   ├── api/                    # Polling and error recovery
│   ├── bus/                    # Procedural 3D model, materials and plates
│   ├── camera/                 # Follow, free orbit and keyboard controls
│   ├── environment/            # Solar lighting calculation
│   ├── map/                    # Map, custom 3D layer, pins and trail
│   ├── tracking/               # GPS validation, heading and movement
│   └── ui/                     # Dashboard and stylesheet
└── tests/                      # Unit, proxy and browser checks
```

The bus model and its materials are created locally in code, not loaded from a separate GLB or texture pack. Its plate texture is generated locally at runtime. No separate model or texture file is required.
