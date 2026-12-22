// Record yourself: camera, live touch counter, review and send.
// The video stays in memory on this phone. Only the count is saved with progress.
(() => {
  const KINDS={pass:['Passing','passes'],set:['Setting','sets'],touch:['Pass & set','touches'],work:['Workout','reps']};
  const MAX=120, LEAD=5;
  const app=()=>window.GVB||null;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  const unit=(k,n)=>n===1?({pass:'pass',set:'set',touch:'touch',work:'rep'})[k]:KINDS[k][1];

  // Latest clips stay in memory so the workout-done screen can send them too.
  let kept=[];
  async function shareFiles(files,text){
    const data={files,text};
    try{
      if(navigator.canShare&&navigator.canShare(data)){await navigator.share(data);return 'Done! If you picked Dad, the video is on its way.'}
      files.forEach(f=>{const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)});
      return "This phone can't send from here, so the video was downloaded. Attach it to a text to Dad.";
    }catch(e){return e&&e.name==='AbortError'?'Not sent. Tap the button to try again.':"That didn't work. Tap the button to try again."}
  }
  const todays=()=>kept.filter(k=>k.at===app()?.today());
  window.GVBClips={list:()=>todays().map(k=>k.label()),share:text=>shareFiles(todays().map(k=>k.file),text)};

  // Listens for the short thump of a ball on arms or hands.
  class Thump{
    constructor(scale){this.scale=scale;this.floor=.01;this.last=-1e9;this.armed=true;this.peak=0}
    hit(level,now){
      const need=Math.max(.035,this.floor*3.5)*this.scale;
      if(this.armed&&level>need&&now-this.last>380){this.last=now;this.armed=false;this.peak=level;return true}
      if(!this.armed){this.peak=Math.max(this.peak,level);if(level<this.peak*.45||now-this.last>900)this.armed=true}
      if(level<need)this.floor+=(level-this.floor)*.04;
      return false;
    }
  }

  class RecordMe extends HTMLElement{
    connectedCallback(){
      const c=app()?.recFor?.()||null;
      this.exercise=c&&c.name||'';this.kind=c&&c.kind||'pass';this.back=!!c;
      this.facing='user';this.count=0;this.secs=0;this.run=0;this.state='setup';
      this.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b&&!b.disabled)this.act(b.dataset.r,b)});
      this.addEventListener('change',e=>{if(e.target.type==='file'&&e.target.files[0])this.useFile(e.target.files[0])});
      this.hide=()=>{if(document.hidden){if(this.state==='rec')this.stop();else if(this.state!=='review'){this.run++;this.closeCam();this.state='setup';this.draw()}}};
      document.addEventListener('visibilitychange',this.hide);
      this.draw();
    }
    disconnectedCallback(){
      this.run++;document.removeEventListener('visibilitychange',this.hide);
      if(this.recorder&&this.recorder.state!=='inactive'){this.recorder.onstop=null;try{this.recorder.stop()}catch{}}
      this.closeCam();this.dropClip();
    }
    title(){return this.kind==='work'&&this.exercise?this.exercise:KINDS[this.kind][0]}
    q(s){return this.querySelector(s)}
    draw(){
      const s=this.state,live=s==='ready'||s==='lead'||s==='rec';
      const head=`<div class="rr-title"><h2>Record</h2><button type="button" class="btn alt" data-a="tab" data-v="${this.back?'work':'home'}">Back to ${this.back?'workout':'workouts'}</button></div>`;
      if(s==='setup'){
        const past=(app()?.state().clips||[]).slice(-5).reverse();
        this.innerHTML=head+`<p class="mut">Film yourself, count your touches, then send the video to Dad.</p>
        <div class="lab">What are you recording?</div>
        <div class="rm-kinds" role="group" aria-label="What are you recording?">${Object.entries(KINDS).map(([k,v])=>`<button type="button" data-r="kind" data-k="${k}" aria-pressed="${k===this.kind}">${esc(v[0])}</button>`).join('')}</div>
        ${this.kind==='work'&&this.exercise?`<p><b>${esc(this.exercise)}</b></p>`:''}
        <button type="button" class="btn sun rm-wide" data-r="open">Open camera</button>
        ${this.note?`<p class="msg" role="status">${esc(this.note)}</p>`:''}
        <label class="btn alt fbtn rm-wide">Use the phone's camera app or a saved video<input type="file" accept="video/*"></label>
        <section class="card"><h3>Get a good video</h3><ul class="rules"><li>Lean the phone against something steady, about 8 to 10 feet away.</li><li>Fit your whole body and the ball in the picture.</li><li>Turn off music and the TV so it can hear the ball.</li></ul>
        <p class="mut rm-small">Your video stays on this phone unless you send it.</p></section>
        ${past.length?`<h3>Recent counts</h3><ul class="list">${past.map(x=>`<li><span>${esc(x.at)} · ${esc(x.name)}</span><b>${esc(x.count)} ${esc(unit(KINDS[x.kind]?x.kind:'work',x.count))}</b></li>`).join('')}</ul>`:''}`;
      }else if(live){
        const auto=this.kind!=='work';
        this.innerHTML=head+`<div class="rm-stage"><video class="rm-video${this.facing==='user'?' mirror':''}" autoplay muted playsinline></video>
          <div class="rm-count" data-p="count"${s==='rec'?'':' hidden'}>${this.count}</div><div class="rm-time" data-p="time"${s==='rec'?'':' hidden'}>0:00</div>
          <div class="rm-lead" data-p="lead" aria-live="assertive"></div></div>
          <p class="mut rm-small">${auto?'It counts the sound of each touch. You can fix the number after.':'Count your reps after, while you watch the video.'} Stops by itself at 2 minutes.</p>
          ${s==='rec'?'<button type="button" class="btn rm-wide rm-stop" data-r="stop">Stop recording</button>':s==='lead'?'<button type="button" class="btn alt rm-wide" data-r="cancel">Cancel</button>':'<button type="button" class="btn sun rm-wide" data-r="start">Start recording</button><button type="button" class="btn alt rm-wide" data-r="flip">Flip camera</button>'}`;
        const v=this.q('video');v.srcObject=this.stream;v.play?.().catch(()=>{});
      }else{
        this.innerHTML=head+`<div class="rm-stage"><video class="rm-video" src="${this.url}" controls playsinline preload="metadata"></video></div>
          <div class="card rm-review"><div class="lab">${esc(this.title())}: how many ${KINDS[this.kind][1]}?</div>
          <div class="rm-adjust"><button type="button" data-r="minus" aria-label="Take one off">&minus;1</button><output data-p="count" aria-live="polite">${this.count}</output><button type="button" data-r="plus" aria-label="Add one">+1</button></div>
          <p class="mut rm-small">${this.auto?'Counted by sound, so check it. Talking or a dropped ball can add extra.':'Tap +1 for each one as you watch.'}</p>
          <button type="button" class="btn alt rm-wide" data-r="recount">Recount while I watch</button>
          <button type="button" class="btn sun rm-wide" data-r="send">Send video to Dad</button>
          ${this.kind&&app()?.state().dad?'<button type="button" class="btn alt rm-wide" data-r="text">Text Dad just the count</button>':''}
          <button type="button" class="btn alt rm-wide" data-r="save"${this.saved?' disabled':''}>${this.saved?'Count saved':'Save count only'}</button>
          ${this.note?`<p class="msg" role="status">${esc(this.note)}</p>`:''}
          <p class="mut rm-small">When Send opens, tap Messages and pick Dad. You can also send it from the finish screen after your workout. Closing the app erases it, so choose Save Video if you want to keep it.</p></div>
          <button type="button" class="btn alt rm-wide" data-r="again">Record another</button>
          <button type="button" class="btn alt rm-wide" data-r="delete">Delete this video</button>`;
      }
    }
    setCount(n){this.count=Math.max(0,n);if(this.clip&&this.state==='review')this.clip.count=this.count;this.saved=false;const c=this.q('[data-p=count]');if(c)c.textContent=this.count;
      const b=this.q('[data-r=save]');if(b){b.disabled=false;b.textContent='Save count only'}}
    act(r,b){
      if(r==='kind'){this.kind=b.dataset.k;this.draw()}
      else if(r==='open')this.open();
      else if(r==='flip'){this.facing=this.facing==='user'?'environment':'user';this.open()}
      else if(r==='start')this.lead();
      else if(r==='cancel'){this.run++;this.state='ready';this.draw()}
      else if(r==='stop')this.stop();
      else if(r==='plus')this.setCount(this.count+1);
      else if(r==='minus')this.setCount(this.count-1);
      else if(r==='recount'){this.setCount(0);const v=this.q('video');v.currentTime=0;v.play().catch(()=>{});v.scrollIntoView({block:'start'})}
      else if(r==='save'){this.saveCount();this.note='';this.draw()}
      else if(r==='send')this.send();
      else if(r==='text'){this.saveCount();const n=(app()?.state().dad||'').replace(/[^\d+]/g,'');location.href='sms:'+n+'?&body='+encodeURIComponent(this.text())}
      else if(r==='delete'){kept=kept.filter(k=>k.file!==this.file);const A=app(),S=A?.state();if(S&&this.entry){S.clips=(S.clips||[]).filter(x=>x!==this.entry);A.save()}this.dropClip();this.count=0;this.state='setup';this.note='Video deleted.';this.draw()}
      else if(r==='again'){this.dropClip();this.count=0;this.note='';this.state='setup';this.draw()}
    }
    async open(){
      const run=++this.run;this.closeCam();this.note='';
      // Audio has to be unlocked by the tap itself on iPhone.
      try{this.ac=new (window.AudioContext||window.webkitAudioContext)();this.ac.resume().catch(()=>{})}catch{this.ac=null}
      try{
        if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw new Error('unsupported');
        const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:this.facing,width:{ideal:1280},height:{ideal:720}},audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
        if(run!==this.run||!this.isConnected){stream.getTracks().forEach(t=>t.stop());return}
        this.stream=stream;
        if(this.ac){this.an=this.ac.createAnalyser();this.an.fftSize=2048;this.ac.createMediaStreamSource(stream).connect(this.an)}
        this.state='ready';
      }catch(e){
        if(run!==this.run)return;
        this.closeCam();this.state='setup';
        this.note=e&&e.name==='NotAllowedError'?'The camera or microphone is blocked. Allow both in the phone settings, or use the button below.':"The camera wouldn't open here. Use the button below instead.";
      }
      this.draw();
    }
    async lead(){
      const run=++this.run;this.state='lead';this.draw();
      try{speechSynthesis.cancel()}catch{}
      for(let i=LEAD;i>0;i--){const l=this.q('[data-p=lead]');if(l)l.textContent=i;await new Promise(r=>setTimeout(r,1000));if(run!==this.run)return}
      this.record(run);
    }
    record(run){
      const type=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
      const chunks=[];
      try{this.recorder=new MediaRecorder(this.stream,Object.assign({videoBitsPerSecond:1500000},type?{mimeType:type}:{}))}
      catch{this.closeCam();this.state='setup';this.note="This phone can't record in the app. Use the button below instead.";this.draw();return}
      const rec=this.recorder;
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      rec.onstop=()=>{const t=(rec.mimeType||type||'video/mp4').split(';')[0];this.closeCam();
        if(!chunks.length){this.state='setup';this.note='Nothing was recorded. Try again.';this.draw();return}
        this.review(new Blob(chunks,{type:t}),this.kind!=='work'&&!!this.heard)};
      this.count=0;this.secs=0;this.heard=false;this.state='rec';this.draw();rec.start(1000);
      navigator.wakeLock?.request('screen').then(w=>{if(this.state==='rec')this.wake=w;else w.release()}).catch(()=>{});
      const t0=performance.now(),th=new Thump(Number(app()?.state().hear)||1),buf=this.an?new Float32Array(this.an.fftSize):null;
      const loop=()=>{
        if(run!==this.run||this.state!=='rec')return;
        const now=performance.now();this.secs=(now-t0)/1000;
        const tm=this.q('[data-p=time]');if(tm)tm.textContent=clock(this.secs);
        if(buf&&this.kind!=='work'&&this.ac.state==='running'){
          this.heard=true;this.an.getFloatTimeDomainData(buf);
          let sum=0;for(let i=buf.length-1024;i<buf.length;i++)sum+=buf[i]*buf[i];
          const hit=th.hit(Math.sqrt(sum/1024),now);
          if(hit&&this.secs>.4)this.setCount(this.count+1);
        }
        if(this.secs>=MAX){this.stop();return}
        requestAnimationFrame(loop);
      };loop();
    }
    stop(){if(this.state!=='rec')return;this.state='stopping';this.run++;if(this.recorder&&this.recorder.state!=='inactive')this.recorder.stop()}
    useFile(f){this.run++;this.closeCam();this.count=0;this.secs=0;this.review(f,false)}
    review(blob,auto){
      this.dropClip();const ext=/webm/.test(blob.type)?'webm':/quicktime/.test(blob.type)?'mov':'mp4';
      this.file=new File([blob],`genesis-${this.kind==='work'?'workout':this.kind}-${app()?.today()||'video'}.${ext}`,{type:blob.type||'video/mp4'});
      this.url=URL.createObjectURL(this.file);this.auto=auto;this.heardCount=this.count;this.hearBase=Number(app()?.state().hear)||1;this.saved=false;this.note='';this.state='review';
      const me={file:this.file,at:app()?.today(),name:this.title(),kind:this.kind,count:this.count,label:()=>me.name+(me.count?`: ${me.count} ${unit(me.kind,me.count)}`:'')};
      this.clip=me;kept=kept.concat(me).slice(-3);this.draw();
    }
    saveCount(){
      const A=app();if(!A||this.saved||!this.count)return;const S=A.state();
      const c={at:A.today(),kind:this.kind,name:this.title(),count:this.count,secs:Math.round(this.secs)};
      // Her correction tunes how loud a touch has to be next time.
      if(this.auto&&Math.max(this.heardCount,this.count)>=5){const r=this.heardCount/this.count,f=r>1.12?1.2:r<.88?.8:1;S.hear=Math.min(2.5,Math.max(.4,this.hearBase*f))}
      S.clips=S.clips||[];
      if(this.entry&&S.clips.includes(this.entry))Object.assign(this.entry,c);else{S.clips.push(c);this.entry=c}
      S.clips=S.clips.slice(-60);this.saved=true;A.save();
    }
    text(){const n=this.count;return `Genesis: ${this.title()}`+(n?`, ${n} ${unit(this.kind,n)}`:'')+(this.secs>=1?` in ${clock(this.secs)}`:'')}
    async send(){
      this.saveCount();
      this.note=await shareFiles([this.file],this.text());
      if(this.isConnected&&this.state==='review'){const v=this.q('video'),t=v?v.currentTime:0;this.draw();if(t)this.q('video').currentTime=t}
    }
    closeCam(){
      this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.an=null;
      if(this.ac){this.ac.close().catch(()=>{});this.ac=null}
      this.wake?.release().catch(()=>{});this.wake=null;
    }
    dropClip(){if(this.url)URL.revokeObjectURL(this.url);this.url='';this.file=null;this.clip=null;this.entry=null;this.saved=false}
  }
  customElements.define('record-me',RecordMe);
})();
