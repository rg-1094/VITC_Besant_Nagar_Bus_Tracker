import express from 'express';
import dotenv from 'dotenv';
import { DateTime } from 'luxon';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: '.env.local', quiet: true });
const app = express();
app.disable('x-powered-by');
const { TRACKING_API_KEY, TRACKING_USER_ID, TRACKING_VEHICLE_ID, TRACKING_MAP_API } = process.env;
const timezone = process.env.TRACKING_TIMEZONE || 'Asia/Kolkata';
const interval = Math.max(1000, Math.min(300000, Number(process.env.POLL_INTERVAL_MS) || 5000));
const cache = new Map(); let lastGeo = 0;
app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
async function upstream(pathname, params) {
  const url = new URL(pathname, 'https://jtrack.in');
  url.search = new URLSearchParams(params).toString();
  let response;
  try { response = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { Accept: 'application/json' } }); }
  catch { throw new Error('Unable to contact tracking server.'); }
  if (!response.ok) throw new Error(`Tracking server returned HTTP ${response.status}.`);
  try { return await response.json(); } catch { throw new Error('Tracking server returned invalid JSON.'); }
}
function endTime(value) {
  if (!value) return null;
  const text = String(value).trim();
  const dt = DateTime.fromISO(text.replace(' ', 'T'), { zone: timezone });
  return dt.isValid ? dt.toMillis() : null;
}
const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined).map(k => [k, obj[k]]));
app.get('/api/snapshot', async (_req, res) => {
  if (![TRACKING_API_KEY, TRACKING_USER_ID, TRACKING_VEHICLE_ID, TRACKING_MAP_API].every(Boolean)) return res.status(503).json({ error: 'Tracking configuration missing. Set the values in .env.local.' });
  try {
    const details = await upstream('/mybus/live_tracking_api.php', { api_key: TRACKING_API_KEY, user_id: TRACKING_USER_ID, vehicle_number: TRACKING_VEHICLE_ID, map_api: TRACKING_MAP_API, request_for: '1' });
    if (Number(details?.status) !== 1) throw new Error('Tracking details unavailable or request rejected.');
    if (!Array.isArray(details.data) || !details.data.length || !details.data[0]) throw new Error('Tracking data is empty.');
    const tracking = pick(details.data[0], ['vehicle_number','tracking_status','allowed_tracking_till','remaining_time']);
    const end = endTime(tracking.allowed_tracking_till);
    if (Number(tracking.tracking_status) === 0 || (end !== null && end <= Date.now())) return res.json({ expired: true, tracking, expiresAt: end, interval, timezone });
    if (Number(tracking.tracking_status) !== 1) throw new Error('Tracking status is unknown; location request withheld.');
    const vehicles = await upstream('/jtrack_customer_app/vehicle_list.php', { api_key: TRACKING_API_KEY, user_id: TRACKING_USER_ID, vehicle_id: TRACKING_VEHICLE_ID });
    if (vehicles.status != null && Number(vehicles.status) !== 1) throw new Error('Vehicle location request rejected.');
    if (!Array.isArray(vehicles.data) || !vehicles.data.length || !vehicles.data[0]) throw new Error('No vehicle location received.');
    // Recheck expiry after the network call; never return a location as live after expiry.
    if (end !== null && end <= Date.now()) return res.json({ expired: true, tracking, expiresAt: end, interval, timezone });
    res.json({ tracking, vehicle: pick(vehicles.data[0], ['lat_message','lon_message','vehicle_number','speed','last_received_datetime','vehicle_image_url','STATUS']), expiresAt: end, interval, timezone });
  } catch (e) { res.status(502).json({ error: e.message || 'Tracking service unavailable.' }); }
});
app.get('/api/locality', async (req,res) => {
  const lat=Number(req.query.lat), lon=Number(req.query.lon);
  if (!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180) return res.status(400).json({error:'Invalid coordinates.'});
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`; const saved=cache.get(key);
  if (saved && Date.now()-saved.at < 3600000) return res.json(saved.data);
  if (Date.now()-lastGeo < 1100) return res.status(429).json({error:'Locality lookup rate limited.'});
  lastGeo=Date.now();
  try {
    const u = new URL('https://nominatim.openstreetmap.org/reverse');
    u.search = new URLSearchParams({format:'jsonv2',lat:String(lat),lon:String(lon),zoom:'14',addressdetails:'1'}).toString();
    const r=await fetch(u, {headers:{'User-Agent':process.env.GEOCODER_USER_AGENT || 'LocalBusTracker3D/1.0 (personal local application)', 'Accept':'application/json'}, signal:AbortSignal.timeout(8000)});
    if (!r.ok) throw new Error(); const d=await r.json(); const a=d.address||{};
    const name=a.suburb||a.city_district||a.town||a.village||a.city||a.county||null;
    const featureLat=Number(d.lat), featureLon=Number(d.lon); const feature=(name && d.name && d.name.toLowerCase() === name.toLowerCase() && Number.isFinite(featureLat) && Number.isFinite(featureLon)) ? {name,coordinates:[featureLon,featureLat]} : null;
    const data={name, feature, source:'OpenStreetMap Nominatim'}; cache.set(key,{at:Date.now(),data});
    if (cache.size>500) cache.delete(cache.keys().next().value);
    res.json(data);
  } catch { res.status(502).json({error:'Locality lookup unavailable.'}); }
});
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
app.use(express.static(path.join(root,'dist')));
app.get('*', (_req,res) => res.sendFile(path.join(root,'dist','index.html'), err => { if(err && !res.headersSent) res.status(404).send('Build the application first, or use npm run dev.'); }));
app.listen(Number(process.env.PORT)||3001, '0.0.0.0', () => console.log('Bus Tracker API listening'));
