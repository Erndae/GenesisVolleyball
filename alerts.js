// Workout alerts: Genesis's phone reports a finished workout, Dad's phone gets the notification.
// The code lives only on the phones, apart from her progress, so data files never carry it.
(() => {
  const SERVER = window.GVB_ALERT_SERVER || '', KEY = 'genesis-vb-alerts';
  const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}};
  const store=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch{}};
  const show=c=>String(c||'').replace(/(.{4})(?=.)/g,'$1-');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  async function api(path,body){
    const r=await fetch(SERVER+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true}:{});
    let d={};try{d=await r.json()}catch{}
    return {status:r.status,...d};
  }
  let busy=false;
  // Anything that couldn't send waits here and goes out next time she's online.
  async function flush(){
    const a=load();if(!SERVER||busy||a.role!=='player'||!a.code||!a.q?.length)return;
    busy=true;
    try{
      for(const m of a.q.slice()){
        const r=await api('/done',{...m,code:a.code});
        if(r.status!==200&&r.status!==400&&r.status!==404)break;
        const n=load();n.q=(n.q||[]).filter(x=>x.id!==m.id);n.last=r.status===200&&(r.sent||r.repeat)?'sent':'off';store(n);
      }
    }catch{}
    busy=false;document.dispatchEvent(new Event('alertchange'));
  }
  function finished(m){
    const a=load();if(!SERVER||a.role!=='player'||!a.code)return;
    a.q=(a.q||[]).concat({...m,id:Date.now().toString(36)+Math.random().toString(36).slice(2,8)}).slice(-10);a.last='waiting';store(a);flush();
  }
  function status(){
    const a=load();if(!SERVER||a.role!=='player'||!a.code)return '';
    return a.last==='sent'?'Dad got an alert that you finished.':a.last==='off'?"Dad's phone isn't connected right now. Ask him to check Workout alerts.":'Dad will get an alert as soon as this phone is online.';
  }
  // Reminders: her phone tells the server when she last started, what's left and when she practices.
  const plan=()=>window.GVB?.plan?.()||{};
  async function sync(test){
    const a=load();if(!SERVER||a.role!=='player'||!a.code||!a.remind||!can()||Notification.permission!=='granted')return null;
    const p=plan(),last=p.last&&p.last>a.remind.since?p.last:a.remind.since,sub=(await subscribe()).toJSON();
    return api('/remind',{code:a.code,sub,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,hour:a.remind.hour,gap:a.remind.gap,last,left:p.left,prac:p.prac,rest:p.rest,test:!!test});
  }
  let wait=0;const changed=()=>{clearTimeout(wait);wait=setTimeout(()=>sync().catch(()=>{}),800)};
  const can=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
  async function subscribe(){
    const reg=await navigator.serviceWorker.ready,{key}=await api('/key');
    let sub=await reg.pushManager.getSubscription();
    const cur=sub?.options?.applicationServerKey;
    if(sub&&cur&&btoa(String.fromCharCode(...new Uint8Array(cur)))!==btoa(String.fromCharCode(...bytes(key)))){await sub.unsubscribe();sub=null}
    return sub||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key)});
  }
  // Phones sometimes swap their notification address, so Dad's phone checks in when opened.
  async function refresh(){
    const a=load();if(!SERVER||a.role!=='dad'||!can()||Notification.permission!=='granted')return;
    try{const s=(await subscribe()).toJSON(),r=await api('/phone',{sub:s,code:a.code,old:a.endpoint});if(r.code)store({...a,endpoint:s.endpoint})}catch{}
  }

  class WorkoutAlerts extends HTMLElement{
    connectedCallback(){this.note='';this.pick='';
      this.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(b&&!b.disabled)this.act(b.dataset.w)});
      this.addEventListener('change',async e=>{const k=e.target.dataset.r;if(!k)return;const a=load();a.remind[k]=+e.target.value;store(a);
        try{const r=await sync();this.say(r?.ok?'Saved.':"Couldn't save. Try again.")}catch{this.say("Saved here. It'll update when you're online.")}});
      this.addEventListener('submit',e=>{e.preventDefault();this.link()});this.draw()}
    draw(){
      const a=load(),role=a.role||this.pick,note=this.note?`<p class="msg" role="status">${esc(this.note)}</p>`:'';
      let h='<div class="rr-title"><h2>Workout alerts</h2><button type="button" class="btn alt" data-a="tab" data-v="prog">Back to progress</button></div>';
      if(!role)h+=`<p class="mut">Dad's phone gets a notification when a workout is finished.</p>${note}<button type="button" class="btn sun rm-wide" data-w="dad">This is Dad's phone</button><button type="button" class="btn alt rm-wide" data-w="player">This is Genesis's phone</button>`;
      else if(role==='dad'&&a.code)h+=`<section class="card"><h3>Alerts are on</h3><p>Send this code to Genesis. She adds it once on her phone.</p><p class="al-code">${show(a.code)}</p>${note}
        <button type="button" class="btn sun rm-wide" data-w="share">Text her the code</button><button type="button" class="btn alt rm-wide" data-w="test">Send a test alert</button>
        <p class="mut rm-small">Keep the code in the family. Anyone who has it can send you workout alerts or receive them.</p><button type="button" class="btn alt rm-wide" data-w="off">Turn off on this phone</button></section>`;
      else if(role==='dad')h+=can()?`<section class="card"><h3>Dad's phone</h3><p>Tap the button, then tap Allow.</p>${note}<button type="button" class="btn sun rm-wide" data-w="on">Turn on alerts</button><button type="button" class="btn alt rm-wide" data-w="reset">Not Dad's phone</button></section>`
        :`<section class="card"><h3>One step first</h3><p>On iPhone, alerts only work from the Home Screen app. In Safari, tap Share, then Add to Home Screen. Open the app from its icon and come back here.</p><button type="button" class="btn alt rm-wide" data-w="reset">Back</button></section>`;
      else if(a.code)h+=`<section class="card"><h3>Connected to Dad</h3><p>When you finish a workout, Dad gets an alert with the day, how much you finished and your pass count. No videos and no name.</p></section>${this.reminders(a)}${note}<button type="button" class="btn alt rm-wide" data-w="off">Disconnect from Dad</button>`;
      else h+=`<form class="card"><h3>Genesis's phone</h3><label class="lab" for="alcode">Type or paste the code from Dad</label><input id="alcode" class="al-in" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX">${note}<button class="btn sun rm-wide">Connect</button><button type="button" class="btn alt rm-wide" data-w="reset">Not Genesis's phone</button></form>`;
      this.innerHTML=h;
    }
    reminders(a){
      const r=a.remind,opt=(v,t,cur)=>`<option value="${v}"${v===cur?' selected':''}>${t}</option>`,at=h=>`${h%12||12}:00 ${h<12?'AM':'PM'}`;
      if(!r)return `<section class="card"><h3>Workout reminders</h3><p>Get a nudge on this phone if you haven't started a workout in a day or two.</p>${can()?'<button type="button" class="btn sun rm-wide" data-w="remind">Turn on reminders</button>':'<p class="mut">On iPhone, open the app from its Home Screen icon to turn these on.</p>'}</section>`;
      return `<section class="card"><h3>Reminders are on</h3><label class="lab" for="rgap">Remind me after</label><select id="rgap" class="al-sel" data-r="gap">${opt(1,'1 day without a workout',r.gap)}${opt(2,'2 days without a workout',r.gap)}</select>
        <label class="lab" for="rhour">What time</label><select id="rhour" class="al-sel" data-r="hour">${[9,10,11,12,13,14,15,16,17,18,19].map(h=>opt(h,at(h),r.hour)).join('')}</select>
        <p class="mut rm-small">None on practice days or after 3 workouts in a week.${plan().prac?.length?'':' Set your practice days on the home screen first.'}</p>
        <button type="button" class="btn alt rm-wide" data-w="rtest">Send a test reminder</button><button type="button" class="btn alt rm-wide" data-w="roff">Turn off reminders</button></section>`;
    }
    say(t){this.note=t;if(this.isConnected)this.draw()}
    async act(w){
      const a=load();
      if(w==='dad'||w==='player'){this.pick=w;this.note='';this.draw()}
      else if(w==='reset'){this.pick='';this.note='';this.draw()}
      else if(w==='on'){
        // iPhone only shows the Allow box if it's asked straight from the tap.
        try{
          const ok=await Notification.requestPermission();
          if(ok!=='granted')return this.say("Notifications are blocked. Turn them on for this app in your phone's settings, then try again.");
          this.say('Turning on…');const sub=(await subscribe()).toJSON(),r=await api('/phone',{sub});
          if(!r.code)throw 0;store({role:'dad',code:r.code,endpoint:sub.endpoint});this.say('');
        }catch{this.say("That didn't work. Check your internet and try again.")}
      }
      else if(w==='remind'){
        try{
          if(await Notification.requestPermission()!=='granted')return this.say("Notifications are blocked. Turn them on for this app in the phone's settings, then try again.");
          store({...load(),remind:{gap:2,hour:16,since:window.GVB.today()}});const r=await sync();if(!r?.ok)throw 0;this.say('');
        }catch{const n=load();delete n.remind;store(n);this.say("That didn't work. Check the internet and try again.")}
      }
      else if(w==='rtest'){this.say('Sending…');try{const r=await sync(true);this.say(r?.sent?'Sent. It should show up in a few seconds.':r?.status===429?"That's enough tests for today.":"It didn't go through. Turn reminders off and on again.")}catch{this.say('No internet. Try again.')}}
      else if(w==='roff'){try{const r=await api('/remind',{code:a.code,off:true});if(r.status!==200&&r.status!==404)throw 0}catch{return this.say('No internet. Try again.')}delete a.remind;store(a);this.say('Reminders are off.')}
      else if(w==='share'){
        const t=`Workout alert code: ${show(a.code)}. In the volleyball app, open Progress, then Workout alerts, and paste it.`;
        if(navigator.share)navigator.share({text:t}).catch(()=>{});else navigator.clipboard.writeText(t).then(()=>this.say('Copied. Paste it in a text to Genesis.'),()=>this.say('Write the code down for her.'));
      }
      else if(w==='test'){this.say('Sending…');try{const r=await api('/done',{code:a.code,test:true,id:'t'+Date.now()});this.say(r.sent?'Sent. It should show up in a few seconds.':"It didn't go through. Turn alerts off and on again.")}catch{this.say('No internet. Try again.')}}
      else if(w==='off'){
        if(a.role==='player'&&a.remind){try{const r=await api('/remind',{code:a.code,off:true});if(r.status!==200&&r.status!==404)throw 0;await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe()}catch{return this.say('No internet. Try again.')}}
        if(a.role==='dad'){try{await api('/remove',{code:a.code,endpoint:a.endpoint});await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe()}catch{return this.say('No internet. Try again.')}}
        store({});this.pick='';this.say('Alerts are off on this phone.');
      }
    }
    async link(){
      // Works with just the code or the whole text message pasted in.
      const t=this.querySelector('#alcode').value.toUpperCase(),hit=t.match(/\b[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}\b/),all=(hit?hit[0]:t).replace(/[^A-Z0-9]/g,''),c=all.length===12?all:'';
      if(!c)return this.say('The code has 12 letters and numbers.');
      try{const r=await api('/check',{code:c});if(!r.ok)return this.say("That code didn't match. Check it with Dad.");store({role:'player',code:c,q:[]});this.say('')}
      catch{this.say('No internet. Try again.')}
    }
  }
  if(SERVER)customElements.define('workout-alerts',WorkoutAlerts);
  window.GVBAlerts={changed,on:!!SERVER,finished,status,linked:()=>!!load().code};
  addEventListener('online',()=>{flush();changed()});addEventListener('load',()=>{flush();refresh();changed()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){flush();changed()}});
})();
