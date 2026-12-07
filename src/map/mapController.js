import maplibregl from 'maplibre-gl';
import * as THREE from 'three';
import {createBus} from '../bus/busModel.js';
import {solarLighting} from '../environment/solar.js';
export function createMap(onMapError){
 const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:[78.9629,20.5937],zoom:4.5,pitch:0,maxPitch:85,maxZoom:24,antialias:false, attributionControl:true});
 map.on('error',e=>onMapError(e.error?.message || 'Map or tile loading failed.'));
 return map;
}
export function makeLayer(movement, onFailure){
 const layer={id:'vehicle-3d',type:'custom',renderingMode:'3d',bus:null,scene:null,renderer:null,lastEnvironment:0,night:0, pins:[], lastPos:null,
 onAdd(map,gl){try{this.map=map;this.camera=new THREE.Camera();this.scene=new THREE.Scene();this.ambient=new THREE.HemisphereLight(0xe2f4ff,0x526077,2);this.scene.add(this.ambient);this.sun=new THREE.DirectionalLight(0xfff2d2,2);this.sun.position.set(-20,30,60);this.scene.add(this.sun);this.bus=createBus();this.scene.add(this.bus.root);this.bus.root.visible=false;this.renderer=new THREE.WebGLRenderer({canvas:map.getCanvas(),context:gl,antialias:false});this.renderer.autoClear=false;}catch(e){onFailure('Bus model initialisation failed: '+e.message);}},
 render(gl,args){if(!this.renderer||!movement.current)return;try{const p=movement.current;this.lastPos=p;const origin=maplibregl.MercatorCoordinate.fromLngLat([p.lng,p.lat],0);const scale=origin.meterInMercatorCoordinateUnits();
 const matrix=new THREE.Matrix4().fromArray(args.defaultProjectionData?.mainMatrix || args.modelViewProjectionMatrix);const local=new THREE.Matrix4().makeTranslation(origin.x,origin.y,origin.z).scale(new THREE.Vector3(scale,-scale,scale));this.camera.projectionMatrix.copy(matrix.multiply(local));
 this.bus.root.visible=true;this.bus.root.rotation.z=-movement.heading*Math.PI/180;
 for(const pin of this.pins){const q=maplibregl.MercatorCoordinate.fromLngLat(pin.lngLat,0);pin.object.position.set((q.x-origin.x)/scale,-(q.y-origin.y)/scale,0);}
 const now=Date.now();if(now-this.lastEnvironment>60000){this.updateEnvironment(p);this.lastEnvironment=now;}
 this.renderer.resetState();this.renderer.render(this.scene,this.camera);
 }catch(e){onFailure('3D rendering error: '+e.message);}},
 updateEnvironment(p){const {sun,day,twilight,night}=solarLighting(new Date(),p.lat,p.lng);this.night=night;this.ambient.intensity=.5+day*1.5;this.sun.intensity=.15+day*1.9;this.sun.color.setRGB(1,.65+.3*day,.42+.48*day);this.sun.position.set(Math.sin(sun.azimuth)*-100,Math.cos(sun.azimuth)*-100,Math.max(.05,Math.sin(sun.altitude))*100);this.bus.setNight(this.night);this.map.getCanvas().style.filter=`brightness(${.65+day*.35}) saturate(${.8+day*.2})`;
 const mix=(a,b,t)=>Math.round(a+(b-a)*t);const rgb=(a,b,t)=>`rgb(${mix(a[0],b[0],t)},${mix(a[1],b[1],t)},${mix(a[2],b[2],t)})`;let sky=rgb([13,22,47],[129,192,228],day);const warmth=4*twilight*(1-twilight);let horizon=`rgb(${mix(35,202,twilight)+Math.round(30*warmth)},${mix(38,222,twilight)+Math.round(7*warmth)},${mix(62,229,twilight)-Math.round(22*warmth)})`;try{this.map.setSky({'sky-color':sky,'horizon-color':horizon,'horizon-fog-blend':.65,'sky-horizon-blend':.7,'fog-color':horizon,'fog-ground-blend':.15,'atmosphere-blend':.7});}catch{}},
 setNumber(n){this.bus?.setPlate(n)},
 addPin(place){if(!this.scene)return;const group=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.10,.10,9,8),new THREE.MeshStandardMaterial({color:'#dfffe5'}));pole.rotation.x=Math.PI/2;pole.position.z=4.5;group.add(pole);const head=new THREE.Mesh(new THREE.SphereGeometry(1.25,12,8),new THREE.MeshStandardMaterial({color:'#39d783',emissive:'#075829',emissiveIntensity:.4}));head.position.z=9;group.add(head);this.scene.add(group);const marker=new maplibregl.Marker({element:makeLabel(place.name),anchor:'bottom',offset:[0,-45]}).setLngLat(place.coordinates).addTo(this.map);this.pins.push({object:group,lngLat:place.coordinates,marker});},
 onRemove(){this.pins.forEach(p=>{p.marker.remove();p.object.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});});this.bus?.dispose();this.renderer?.dispose();}
 };return layer;
}
function makeLabel(name){const el=document.createElement('div');el.className='place-label';el.textContent=name;return el;}
export function addTrail(map){map.addSource('history',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:[]}}});map.addLayer({id:'history-outline',type:'line',source:'history',paint:{'line-color':'#103d2c','line-width':7,'line-opacity':.7},layout:{'line-cap':'round','line-join':'round'}});map.addLayer({id:'history-line',type:'line',source:'history',paint:{'line-color':'#41e481','line-width':4,'line-opacity':.95},layout:{'line-cap':'round','line-join':'round'}});return segments=>map.getSource('history')?.setData({type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:segments.filter(s=>s.length>=2)}});}
