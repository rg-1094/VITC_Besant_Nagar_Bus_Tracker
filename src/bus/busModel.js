import * as THREE from 'three';
// Dimensions in metres. The source icon is 32x32, viewed from above; side livery is necessarily an approximation.
export const palette = { body: '#f4cc21', accent: '#1260b4', dark: '#202b33', glass: '#29495f', trim: '#ced6d5' };
export function createBus() {
 const root=new THREE.Group();
 const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...extra});
 const body=mat(palette.body), blue=mat(palette.accent), black=mat(palette.dark), glass=mat(palette.glass,{metalness:.15,roughness:.22}), silver=mat(palette.trim,{metalness:.35}), red=mat('#c7322d',{emissive:'#5b0804'}), white=mat('#fff3ca',{emissive:'#000000'});
 function box(w,l,h,x,y,z,m){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,l,h),m);mesh.position.set(x,y,z);root.add(mesh);return mesh;}
 // Front is +Y. Ground is z=0. Body approximately 2.5m x 10.8m x 3.4m.
 box(2.45,10.8,2.75,0,0,1.85,body); box(2.38,10.3,.22,0,0,3.33,body);
 box(1.1,9.8,.035,0,0,3.46,blue); box(2.5,10.8,.24,0,0,.63,black);
 // Distinctive belt stripe, side windows and window pillars.
 for(const side of [-1,1]) {
  box(.025,10.25,.2,side*1.233,0,1.48,blue);
  for(let i=0;i<6;i++) box(.03,1.32,.87,side*1.24,-4.08+i*1.59,2.57,glass);
  box(.035,1.05,1.95,side*1.25,3.86,1.97,black); box(.045,.88,1.3,side*1.28,3.86,2.24,glass);box(.05,.03,1.8,side*1.31,3.86,1.98,silver);
  // Wheel axles aligned on X.
  for(const y of [-3.55,3.45]) { const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.24,20),black);wheel.rotation.z=Math.PI/2;wheel.position.set(side*1.25,y,.48);root.add(wheel); const hub=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.25,16),silver);hub.rotation.z=Math.PI/2;hub.position.set(side*1.38,y,.48);root.add(hub); }
  box(.1,.65,.13,side*1.3,4.65,2.55,black);
 }
 // front windshield, rear window and bumpers
 box(2.15,.04,1.05,0,5.41,2.55,glass); box(2.05,.04,.78,0,-5.41,2.72,glass);
 box(2.5,.13,.25,0,5.46,.64,black); box(2.5,.13,.25,0,-5.46,.64,black);
 box(1.55,.035,.28,0,5.48,1.1,black);
 for(const x of [-.88,.88]){box(.34,.045,.19,x,5.5,1.0,white);box(.22,.045,.4,x,-5.49,1.08,red)}
 // Registration plates are part of the bus, not independent markers.
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d');
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const plateMat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});
 // PlaneGeometry has normal +Z; rotate to face +Y / -Y respectively.
 const front=new THREE.Mesh(new THREE.PlaneGeometry(1.18,.3),plateMat);front.position.set(0,5.54,.78);front.rotation.x=Math.PI/2;front.rotateY(Math.PI);root.add(front);
 const rear=new THREE.Mesh(new THREE.PlaneGeometry(1.18,.3),plateMat);rear.position.set(0,-5.54,.78);rear.rotation.x=Math.PI/2;root.add(rear);
 function setPlate(number){ctx.fillStyle='#f8f5e9';ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#1d2321';ctx.lineWidth=12;ctx.strokeRect(10,10,1004,236);ctx.fillStyle='#181c1a';ctx.font='bold 132px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(number || '—',512,132,950);tex.needsUpdate=true;}
 setPlate('—');
 // Map tiles are not Three.js surfaces: a subtle translucent light footprint provides the road-light visual.
 const beamMat=new THREE.MeshBasicMaterial({color:0xffe6a8,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-.8,5.48,.055,-4,19,.055,4,19,.055, -.8,5.48,.055,4,19,.055,.8,5.48,.055],3));geo.computeVertexNormals();root.add(new THREE.Mesh(geo,beamMat));
 return {root,setPlate,setNight(value){beamMat.opacity=.16*value;white.emissive.setRGB(value*.85,value*.7,value*.4);},dispose(){root.traverse(o=>{o.geometry?.dispose();});new Set([body,blue,black,glass,silver,red,white,plateMat,beamMat]).forEach(m=>m.dispose());tex.dispose();}};
}
