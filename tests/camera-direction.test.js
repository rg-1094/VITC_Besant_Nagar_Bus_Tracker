import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCamera } from '../src/camera/cameraController.js';

function setup(){
 const handlers={};
 const canvas={tabIndex:0,addEventListener(name,fn){handlers[name]=fn;},focus(){},setPointerCapture(){}};
 const map={bearing:0,pitch:78,zoom:22.3,center:{lng:80,lat:12},dragPan:{disable(){}},getCanvas:()=>canvas,on(){},getBearing(){return this.bearing;},getPitch(){return this.pitch;},getZoom(){return this.zoom;},getCenter(){return this.center;},jumpTo(opts){if(opts.bearing!==undefined)this.bearing=opts.bearing;if(opts.pitch!==undefined)this.pitch=opts.pitch;if(opts.zoom!==undefined)this.zoom=opts.zoom;if(opts.center)this.center={lng:opts.center[0],lat:opts.center[1]};},panBy(){}};
 const movement={current:{lat:12,lng:80},heading:0};let mode='';const camera=createCamera(map,movement,m=>mode=m);camera.initialize();
 const drag=(x0,y0,x1,y1)=>{handlers.pointerdown({button:0,clientX:x0,clientY:y0,pointerId:1});handlers.pointermove({clientX:x1,clientY:y1});handlers.pointerup({});};
 return {map,movement,camera,drag,getMode:()=>mode};
}
test('horizontal mouse drags use inverted bearing direction, without changing pitch or GPS',()=>{
 const {map,movement,drag,getMode}=setup();const initial={...movement.current};
 drag(100,100,0,100);assert.equal(map.bearing,-35);assert.equal(map.pitch,78);assert.equal(getMode(),'free');assert.deepEqual(movement.current,initial);assert.equal(movement.heading,0);
 drag(0,100,100,100);assert.equal(map.bearing,0);assert.equal(map.pitch,78);assert.deepEqual(movement.current,initial);assert.equal(movement.heading,0);
 drag(100,100,200,100);assert.equal(map.bearing,35);
});
test('vertical drag is inverted without changing bearing or GPS, and recenter stays smooth',()=>{
 const {map,movement,camera,drag,getMode}=setup();const initial={...movement.current};
 drag(100,100,100,110);assert.ok(Math.abs(map.pitch-76.2)<1e-9);assert.equal(map.bearing,0);
 drag(100,110,100,100);assert.ok(Math.abs(map.pitch-78)<1e-9);assert.equal(map.bearing,0);
 drag(100,100,100,90);assert.ok(Math.abs(map.pitch-79.8)<1e-9);assert.deepEqual(movement.current,initial);assert.equal(movement.heading,0);
 drag(100,100,200,100);camera.returnToBus();assert.equal(getMode(),'follow');camera.tick(performance.now()+16);assert.ok(map.bearing>0&&map.bearing<35);assert.ok(map.pitch>78&&map.pitch<79.8);
});
