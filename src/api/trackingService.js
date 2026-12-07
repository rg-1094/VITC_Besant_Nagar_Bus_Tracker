export class TrackingService {
 constructor(onSnapshot,onError){this.onSnapshot=onSnapshot;this.onError=onError;this.timer=null;this.stopped=false;this.abort=null;this.interval=5000;this.started=false;}
 start(){if(this.stopped||this.started)return;this.started=true;this.poll();}
 async poll(){if(this.stopped)return;this.abort=new AbortController();try{const response=await fetch('/api/snapshot',{cache:'no-store',signal:this.abort.signal});let body;try{body=await response.json();}catch{throw new Error('Invalid response from local tracking proxy.');}if(!response.ok)throw new Error(body.error||`Tracking request failed (${response.status}).`);if(this.stopped)return;this.interval=body.interval||5000;this.onSnapshot(body);if(body.expired)this.stop();}catch(e){if(!this.stopped)this.onError(e.message||'Unable to connect.');}finally{this.abort=null;if(!this.stopped)this.timer=setTimeout(()=>this.poll(),this.interval);}}
 stop(){this.stopped=true;clearTimeout(this.timer);this.timer=null;this.abort?.abort();}
}
