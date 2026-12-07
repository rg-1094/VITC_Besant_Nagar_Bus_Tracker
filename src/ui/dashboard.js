const $=id=>document.getElementById(id);
export const ui={vehicle:$('vehicle'),status:$('status'),dot:$('status-dot'),top:$('top-status'),locality:$('locality'),speed:$('speed'),updated:$('updated'),remaining:$('remaining'),vehicleStatus:$('vehicle-status'),error:$('error'),mode:$('mode'),loading:$('loading'),loadingText:$('loading-text'),clock:$('clock'),
 setStatus(kind,message){this.status.textContent=message;this.top.textContent=kind==='live'?'LIVE':kind==='expired'?'EXPIRED':kind==='stale'?'STALE':kind==='error'?'OFFLINE':'CONNECTING';this.dot.className='dot '+(kind==='live'?'live':kind==='expired'||kind==='error'?'bad':'');},
 showError(message){this.error.textContent=message||'';},ready(){this.loading.classList.add('hidden');}};
