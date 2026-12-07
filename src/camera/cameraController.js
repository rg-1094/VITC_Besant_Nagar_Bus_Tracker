import {shortestAngle} from '../tracking/movement.js';
export function createCamera(map,movement,onMode){
 let mode='follow',recenter=false, keys=new Set(), first=false, last=performance.now();
 const canvas=map.getCanvas();canvas.tabIndex=0;
 function free(){if(mode!=='free'){mode='free';recenter=false;onMode(mode);}}
 // Left drag rotates; pan is deliberately reserved for keyboard. Native right drag is also supported.
 map.dragPan.disable();let down=null;
 canvas.addEventListener('pointerdown',e=>{canvas.focus();if(e.button!==0)return;down={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)+Math.abs(dy)>0){free();map.jumpTo({bearing:map.getBearing()+dx*.35,pitch:Math.max(10,Math.min(85,map.getPitch()-dy*.18))});down={x:e.clientX,y:e.clientY};}});
 const stop=()=>{down=null};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
 map.on('rotatestart',e=>{if(e.originalEvent)free();});map.on('zoomstart',e=>{if(e.originalEvent)free();});
 canvas.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();free();keys.add(e.key);if(e.shiftKey)keys.add('Shift');else keys.delete('Shift');}else if(e.key.toLowerCase()==='r'){e.preventDefault();returnToBus();}});
 canvas.addEventListener('keyup',e=>{keys.delete(e.key);if(!e.shiftKey)keys.delete('Shift');});canvas.addEventListener('blur',()=>keys.clear());
 function returnToBus(){if(!movement.current)return;mode='follow';recenter=true;onMode(mode);}
 function initialize(){if(first||!movement.current)return;first=true;map.jumpTo({center:[movement.current.lng,movement.current.lat],zoom:22.3,pitch:78,bearing:movement.heading});onMode(mode);}
 function tick(now){let dt=Math.min((now-last)/1000,.05);last=now;const p=movement.current;if(!p||!first)return;
 if(mode==='follow'){const cur=map.getCenter();const f=1-Math.exp(-dt*(recenter?2.3:4));const bearing=map.getBearing()+shortestAngle(map.getBearing(),movement.heading)*f;const options={center:[cur.lng+(p.lng-cur.lng)*f,cur.lat+(p.lat-cur.lat)*f],bearing};if(recenter){options.pitch=map.getPitch()+(78-map.getPitch())*f;options.zoom=map.getZoom()+(22.3-map.getZoom())*f;if(Math.abs(map.getPitch()-78)<.15&&Math.abs(map.getZoom()-22.3)<.02&&Math.abs(shortestAngle(map.getBearing(),movement.heading))<.5)recenter=false;} map.jumpTo(options);
 }else if(keys.size){let altitude=keys.has('Shift');let dy=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);let dx=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);if(altitude&&dy)map.setZoom(Math.max(2,Math.min(24,map.getZoom()+dy*dt*.9)));else if(dy||dx)map.panBy([dx*260*dt,dy*260*dt],{duration:0});}}
 return {tick,initialize,returnToBus};
}
