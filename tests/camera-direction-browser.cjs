const { chromium } = require('@playwright/test');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.route('**/api/snapshot',r=>r.fulfill({json:{tracking:{vehicle_number:'TEST PLATE',tracking_status:1},vehicle:{lat_message:'12.9',lon_message:'80.2',vehicle_number:'TEST PLATE',last_received_datetime:new Date().toISOString()},expiresAt:Date.now()+3600000,interval:5000}}));
  await page.route('**/api/locality?*',r=>r.fulfill({json:{name:'Test location'}}));
  await page.goto('http://127.0.0.1:5173/');
  await page.waitForSelector('#loading.hidden',{state:'attached',timeout:30000});
  await page.evaluate(async()=>{
   const resource=performance.getEntriesByType('resource').find(e=>e.name.includes('/node_modules/.vite/deps/maplibre-gl.js?'));if(!resource)throw Error('MapLibre module not found');const {default:maplibre}=await import(resource.name);
   const original=maplibre.Map.prototype.jumpTo;window.__bearingEvents=[];
   maplibre.Map.prototype.jumpTo=function(options,...rest){if(options.bearing!==undefined && options.pitch!==undefined)window.__bearingEvents.push({before:this.getBearing(),after:options.bearing,pitchBefore:this.getPitch(),pitchAfter:options.pitch});return original.call(this,options,...rest);};
  });
  async function drag(x0,x1){await page.evaluate(()=>window.__bearingEvents=[]);await page.mouse.move(x0,500);await page.mouse.down();await page.mouse.move(x1,500,{steps:8});await page.mouse.up();return page.evaluate(()=>window.__bearingEvents);}
  const left=await drag(900,800),right=await drag(800,900);
  if(!left.length||left.some(e=>e.after>=e.before))throw Error('Left drag did not decrease map bearing');
  if(!right.length||right.some(e=>e.after<=e.before))throw Error('Right drag did not increase map bearing');
  if([...left,...right].some(e=>e.pitchAfter!==e.pitchBefore))throw Error('Horizontal drag changed vertical pitch');
  async function vertical(y0,y1){await page.evaluate(()=>window.__bearingEvents=[]);await page.mouse.move(900,y0);await page.mouse.down();await page.mouse.move(900,y1,{steps:8});await page.mouse.up();return page.evaluate(()=>window.__bearingEvents);}
  const up=await vertical(500,480),down=await vertical(480,500);
  if(!up.length||up.some(e=>e.pitchAfter<=e.pitchBefore))throw Error('Up drag did not increase pitch');
  if(!down.length||down.some(e=>e.pitchAfter>=e.pitchBefore))throw Error('Down drag did not decrease pitch');
  if([...up,...down].some(e=>e.after!==e.before))throw Error('Vertical drag changed bearing');
  if(await page.locator('#mode').innerText()!=='FREE CAMERA')throw Error('Drag did not enter free camera');
  await page.locator('#recenter').click();if(await page.locator('#mode').innerText()!=='FOLLOWING BUS')throw Error('Recenter failed');
  console.log('Browser drag passed: left/right and up/down are inverted; each axis preserves the other; recenter restored follow mode.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
