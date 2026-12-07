const R=6371000;
export function distance(a,b){const toRad=Math.PI/180, p1=a.lat*toRad,p2=b.lat*toRad,dp=(b.lat-a.lat)*toRad,dl=(b.lng-a.lng)*toRad;return 2*R*Math.asin(Math.min(1,Math.sqrt(Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2)));}
export function bearing(a,b){let r=Math.PI/180, dl=(b.lng-a.lng)*r,p1=a.lat*r,p2=b.lat*r;return (Math.atan2(Math.sin(dl)*Math.cos(p2),Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl))/r+360)%360;}
export function validCoord(lat,lng){return Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=85&&Math.abs(lng)<=180&&!(lat===0&&lng===0);}
export const shortestAngle=(a,b)=>((b-a+540)%360)-180;
export class Movement {
 constructor(){this.current=null;this.start=null;this.target=null;this.heading=0;this.headingKnown=false;this.startHeading=0;this.targetHeading=0;this.t0=0;this.duration=5000;this.lastFix=null;}
 update(pos,duration=5000){const now=performance.now(); if(!this.current){this.current={...pos};this.target={...pos};this.lastFix={...pos};return {first:true,jump:false};}
 this.tick(now);const d=distance(this.lastFix,pos);const jump=d>2000;this.start={...this.current};this.target={...pos};this.startHeading=this.heading;if(d>=4&&!jump)this.headingKnown=true;this.targetHeading=d>=4&&!jump?bearing(this.lastFix,pos):this.heading;this.t0=now;this.duration=jump?1000:Math.max(1000,Math.min(duration,10000));this.lastFix={...pos};return {first:false,jump}; }
 tick(now=performance.now()){if(!this.start||!this.target)return this.current;const t=Math.min(1,Math.max(0,(now-this.t0)/this.duration));const v=t*t*(3-2*t);let dl=((this.target.lng-this.start.lng+540)%360)-180;this.current={lat:this.start.lat+(this.target.lat-this.start.lat)*v,lng:((this.start.lng+dl*v+540)%360)-180};this.heading=(this.startHeading+shortestAngle(this.startHeading,this.targetHeading)*v+360)%360;return this.current;}
}
