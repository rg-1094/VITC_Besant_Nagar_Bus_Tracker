import SunCalc from 'suncalc';
function smoothstep(x,a,b){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
export function solarLighting(date,lat,lng){const sun=SunCalc.getPosition(date,lat,lng);const altitude=sun.altitude*180/Math.PI;return {sun,altitude,day:smoothstep(altitude,-6,8),twilight:smoothstep(altitude,-12,-3),night:1-smoothstep(altitude,-6,-1)};}
