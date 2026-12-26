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

  // Finds ball hits: short thuds that jump out from the sound around them in several pitch ranges at once.
  const BANDS=[[60,200],[150,500],[400,1500],[1500,6000]], STEP=.01;
  class HitFinder{
    constructor(rate){
      this.n=Math.round(rate*STEP);this.fill=0;this.env=[];
      this.f=BANDS.map(([lo,hi])=>[this.coef('hp',lo,rate),this.coef('lp',Math.min(hi,rate*.45),rate)]);
      this.z=BANDS.map(()=>[0,0,0,0]);this.acc=BANDS.map(()=>0);
    }
    coef(type,hz,rate){
      const w=2*Math.PI*hz/rate,c=Math.cos(w),a=Math.sin(w)/Math.SQRT2,g=1+a,b=type==='lp'?(1-c)/2:(1+c)/2;
      return [b/g,(type==='lp'?2:-2)*b/g,b/g,-2*c/g,(1-a)/g];
    }
    push(x){
      for(let i=0;i<x.length;i++){
        for(let k=0;k<BANDS.length;k++){
          const [h,l]=this.f[k],z=this.z[k];let v=x[i],y=h[0]*v+z[0];
          z[0]=h[1]*v-h[3]*y+z[1];z[1]=h[2]*v-h[4]*y;v=y;
          y=l[0]*v+z[2];z[2]=l[1]*v-l[3]*y+z[3];z[3]=l[2]*v-l[4]*y;this.acc[k]+=y*y;
        }
        if(++this.fill===this.n){this.env.push(this.acc.map(a=>Math.log(Math.sqrt(a/this.n)+1e-5)));this.acc.fill(0);this.fill=0}
      }
    }
    score(){
      // Height above the typical level of the nearby 1.2 seconds, averaged over the bands.
      const E=this.env,N=E.length,out=new Float32Array(N);
      for(let k=0;k<BANDS.length;k++)for(let s=0;s<N;s+=10){
        const w=[];for(let i=Math.max(0,s-60);i<Math.min(N,s+60);i++)w.push(E[i][k]);
        w.sort((a,b)=>a-b);const mid=w[w.length>>1];
        for(let i=s;i<Math.min(N,s+10);i++)out[i]+=Math.min(3.5,Math.max(-1,E[i][k]-mid))/BANDS.length;
      }
      return out;
    }
    hits(scale=1){
      const d=this.score(),need=1.15*scale,gap=38,cand=[];
      for(let i=1;i<d.length-1;i++){
        if(d[i]<need||d[i]<d[i-1]||d[i]<d[i+1])continue;
        let before=9;for(let j=Math.max(0,i-9);j<i;j++)before=Math.min(before,d[j]);
        if(d[i]-before>.8*scale)cand.push(i);
      }
      const keep=[];
      cand.sort((a,b)=>d[b]-d[a]).forEach(i=>{if(keep.every(k=>Math.abs(k-i)>=gap))keep.push(i)});
      return keep.sort((a,b)=>a-b).map(i=>i*STEP);
    }
  }
  // Second pass: talking can cover a hit. If she has a steady beat and one is missing,
  // look for a fainter thud right where it should be. Nothing is added without some sound there.
  HitFinder.prototype.rhythm=function(scale=1){
    const base=this.hits(scale);this.filled=[];
    const g=base.slice(1).map((t,i)=>t-base[i]).filter(v=>v>.45&&v<1.6).sort((a,b)=>a-b);if(g.length<4)return base;
    let beat=0,most=0;for(const p of g){const n=g.filter(v=>Math.abs(v-p)<p*.15).length;if(n>most){most=n;beat=p}}
    if(most<4||most<g.length*.5)return base;
    const near=g.filter(v=>Math.abs(v-beat)<beat*.15);beat=near[near.length>>1];
    const d=this.score();
    for(let i=0;i<base.length-1;i++){
      const gap=base[i+1]-base[i],n=Math.round(gap/beat);if(n<2||n>4||Math.abs(gap/n-beat)>beat*.15)continue;
      for(let k=1;k<n;k++){
        const c=Math.round((base[i]+gap*k/n)/STEP),w=Math.round(beat*.2/STEP);let top=-9,at=c;
        for(let j=c-w;j<=c+w;j++)if(d[j]>top){top=d[j];at=j}
        if(top>=.7*scale)this.filled.push(at*STEP);
      }
    }
    return base.concat(this.filled).sort((a,b)=>a-b);
  };
  window.GVBHits=HitFinder;
  // Sends raw microphone sound to the hit finder, off the main thread.
  const TAP=`registerProcessor('tap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0}
    process(i){const c=i[0][0];if(c){this.b.set(c,this.n);this.n+=c.length;if(this.n>=4096){this.port.postMessage(this.b.slice());this.n=0}}return true}})`;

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
      if(s==='busy'){this.innerHTML=head+'<p class="msg" role="status">Counting the hits in your video…</p>'}
      else if(s==='setup'){
        const past=(app()?.state().clips||[]).slice(-5).reverse();
        this.innerHTML=head+`<p class="mut">Film yourself, count your touches, then send the video to Dad.</p>
        <div class="lab">What are you recording?</div>
        <div class="rm-kinds" role="group" aria-label="What are you recording?">${Object.entries(KINDS).map(([k,v])=>`<button type="button" data-r="kind" data-k="${k}" aria-pressed="${k===this.kind}">${esc(v[0])}</button>`).join('')}</div>
        ${this.kind==='work'&&this.exercise?`<p><b>${esc(this.exercise)}</b></p>`:''}
        <button type="button" class="btn sun rm-wide" data-r="open">Open camera</button>
        ${this.note?`<p class="msg" role="status">${esc(this.note)}</p>`:''}
        <label class="btn alt fbtn rm-wide">Use the phone's camera app or a saved video<input type="file" accept="video/*"></label>
        <section class="card"><h3>Get a good video</h3><ul class="rules"><li><b>Quiet room.</b> TV, music and fans off. No talking until you finish.</li><li><b>Phone 6 to 8 feet away,</b> standing up and leaning on something solid at waist height.</li><li><b>Light behind the phone,</b> so it shines on you.</li><li><b>Tape a spot on the floor</b> and stay near it so you stay in the picture.</li><li><b>Dropped it? Stop and start a new video.</b> Floor bounces can count as passes.</li><li><b>Keep it to 20 to 60 seconds.</b></li></ul>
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
        this.innerHTML=head+`<div class="rm-stage"><video class="rm-video" src="${this.url}" controls playsinline preload="metadata"></video><div class="rm-count" data-p="playcount" hidden>0</div></div>
          ${this.kind==='work'?'':'<div class="rm-ticks" data-p="ticks" aria-hidden="true"></div>'}
          <div class="card rm-review"><div class="lab">${esc(this.title())}: how many ${KINDS[this.kind][1]}?</div>
          <div class="rm-adjust"><button type="button" data-r="minus" aria-label="Take one off">&minus;1</button><output data-p="count" aria-live="polite">${this.count}</output><button type="button" data-r="plus" aria-label="Add one">+1</button></div>
          <p class="mut rm-small">${this.auto?'Tap Watch it count to check. Pause at a mistake, then tap +1 or −1 to fix it there.'+(this.filled.length?` It was noisy, so ${this.filled.length} came from your rhythm. Those marks are lighter.`:''):'Tap +1 for each one as you watch.'}</p>
          ${this.auto?'<button type="button" class="btn rm-wide" data-r="check">Watch it count</button>':''}
          <button type="button" class="btn alt rm-wide" data-r="recount">Recount while I watch</button>
          <button type="button" class="btn sun rm-wide" data-r="send">Send video to Dad</button>
          ${this.kind&&app()?.state().dad?'<button type="button" class="btn alt rm-wide" data-r="text">Text Dad just the count</button>':''}
          <button type="button" class="btn alt rm-wide" data-r="save"${this.saved?' disabled':''}>${this.saved?'Count saved':'Save count only'}</button>
          ${this.note?`<p class="msg" role="status">${esc(this.note)}</p>`:''}
          <p class="mut rm-small">When Send opens, tap Messages and pick Dad. You can also send it from the finish screen after your workout. Closing the app erases it, so choose Save Video if you want to keep it.</p></div>
          <button type="button" class="btn alt rm-wide" data-r="again">Record another</button>
          <button type="button" class="btn alt rm-wide" data-r="delete">Delete this video</button>`;
        this.follow();
      }
    }
    setCount(n){this.count=Math.max(0,n);if(this.clip&&this.state==='review')this.clip.count=this.count;this.saved=false;const c=this.q('[data-p=count]');if(c)c.textContent=this.count;
      const b=this.q('[data-r=save]');if(b){b.disabled=false;b.textContent='Save count only'}}
    setMarks(m){this.marks=m;this.setCount(m.length);this.ticks()}
    ticks(){
      const v=this.q('video'),bar=this.q('[data-p=ticks]'),d=Number.isFinite(v?.duration)&&v.duration||this.secs;
      if(bar)bar.innerHTML=d?this.marks.map(t=>`<i class="${this.filled?.includes(t)?'est':''}" style="left:${Math.min(100,t/d*100).toFixed(2)}%"></i>`).join(''):'';
    }
    follow(){
      // While the video plays, the number on it climbs with each counted hit.
      const v=this.q('video'),c=this.q('[data-p=playcount]');if(!v||!c)return;let was=0;
      const show=()=>{if(!v.isConnected)return;const n=this.marks.filter(t=>t<=v.currentTime+.02).length;c.hidden=!v.currentTime;
        if(n!==was){c.textContent=n;if(n>was){c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop')}was=n}
        if(!v.paused&&!v.ended)requestAnimationFrame(show)};
      v.addEventListener('play',show);v.addEventListener('seeked',show);v.addEventListener('loadedmetadata',()=>this.ticks());this.ticks();
    }
    act(r,b){
      if(r==='kind'){this.kind=b.dataset.k;this.draw()}
      else if(r==='open')this.open();
      else if(r==='flip'){this.facing=this.facing==='user'?'environment':'user';this.open()}
      else if(r==='start')this.lead();
      else if(r==='cancel'){this.run++;this.state='ready';this.draw()}
      else if(r==='stop')this.stop();
      else if(r==='plus')this.setMarks([...this.marks,this.q('video')?.currentTime||0].sort((a,b)=>a-b));
      else if(r==='minus'){const t=this.q('video')?.currentTime||0,m=this.marks;if(!m.length)return;
        let k=m.length-1;if(t>0)m.forEach((x,i)=>{if(Math.abs(x-t)<Math.abs(m[k]-t))k=i});this.setMarks(m.filter((_,i)=>i!==k))}
      else if(r==='check'){const v=this.q('video');v.currentTime=0;v.play().catch(()=>{});v.scrollIntoView({block:'start'})}
      else if(r==='recount'){this.setMarks([]);const v=this.q('video');v.currentTime=0;v.play().catch(()=>{});v.scrollIntoView({block:'start'})}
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
        if(this.ac?.audioWorklet)try{
          const ac=this.ac,u=URL.createObjectURL(new Blob([TAP],{type:'text/javascript'}));
          await ac.audioWorklet.addModule(u).finally(()=>URL.revokeObjectURL(u));
          if(run!==this.run||!this.isConnected){stream.getTracks().forEach(t=>t.stop());return}
          const node=new AudioWorkletNode(ac,'tap',{numberOfOutputs:1}),mute=ac.createGain();mute.gain.value=0;
          ac.createMediaStreamSource(stream).connect(node).connect(mute).connect(ac.destination);
          node.port.onmessage=e=>{if(this.state==='rec'&&this.finder)this.finder.push(e.data)};this.tapped=true;
        }catch{this.tapped=false}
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
        this.review(new Blob(chunks,{type:t}),this.finder)};
      this.count=0;this.marks=[];this.secs=0;this.finder=this.tapped&&this.kind!=='work'?new HitFinder(this.ac.sampleRate):null;this.state='rec';this.draw();rec.start(1000);
      navigator.wakeLock?.request('screen').then(w=>{if(this.state==='rec')this.wake=w;else w.release()}).catch(()=>{});
      const t0=performance.now();let next=1;
      const loop=()=>{
        if(run!==this.run||this.state!=='rec')return;
        this.secs=(performance.now()-t0)/1000;
        const tm=this.q('[data-p=time]');if(tm)tm.textContent=clock(this.secs);
        if(this.finder&&this.secs>=next){next=this.secs+.5;const n=this.finder.hits(this.ear()).length,c=this.q('[data-p=count]');if(c)c.textContent=n}
        if(this.secs>=MAX){this.stop();return}
        requestAnimationFrame(loop);
      };loop();
    }
    stop(){if(this.state!=='rec')return;this.state='stopping';this.run++;if(this.recorder&&this.recorder.state!=='inactive')this.recorder.stop()}
    ear(){return Number(app()?.state().ear)||1}
    async useFile(f){
      const run=++this.run;this.closeCam();this.count=0;this.marks=[];this.secs=0;let finder=null;
      if(this.kind!=='work'){
        this.state='busy';this.draw();
        try{const ac=new (window.AudioContext||window.webkitAudioContext)(),a=await ac.decodeAudioData(await f.arrayBuffer());ac.close().catch(()=>{});
          finder=new HitFinder(a.sampleRate);finder.push(a.getChannelData(0));this.secs=a.duration}catch{finder=null}
        if(run!==this.run||!this.isConnected)return;
      }
      this.review(f,finder);
    }
    review(blob,finder){const auto=!!finder;this.marks=auto?finder.rhythm(this.ear()):[];this.filled=auto?finder.filled:[];this.count=this.marks.length;
      this.dropClip();const ext=/webm/.test(blob.type)?'webm':/quicktime/.test(blob.type)?'mov':'mp4';
      this.file=new File([blob],`genesis-${this.kind==='work'?'workout':this.kind}-${app()?.today()||'video'}.${ext}`,{type:blob.type||'video/mp4'});
      this.url=URL.createObjectURL(this.file);this.auto=auto;this.heardCount=this.count;this.earBase=this.ear();this.saved=false;this.note='';this.state='review';
      const me={file:this.file,at:app()?.today(),name:this.title(),kind:this.kind,count:this.count,label:()=>me.name+(me.count?`: ${me.count} ${unit(me.kind,me.count)}`:'')};
      this.clip=me;kept=kept.concat(me).slice(-3);this.draw();
    }
    saveCount(){
      const A=app();if(!A||this.saved||!this.count)return;const S=A.state();
      const c={at:A.today(),kind:this.kind,name:this.title(),count:this.count,secs:Math.round(this.secs)};
      // Her correction tunes how loud a touch has to be next time.
      if(this.auto&&Math.max(this.heardCount,this.count)>=5){const r=this.heardCount/this.count,f=r>1.08?1.12:r<.92?.88:1;S.ear=Math.min(1.6,Math.max(.6,this.earBase*f))}
      S.clips=S.clips||[];
      if(this.entry&&S.clips.includes(this.entry))Object.assign(this.entry,c);else{S.clips.push(c);this.entry=c}
      S.clips=S.clips.slice(-60);this.saved=true;A.save();A.badges();
    }
    text(){const n=this.count;return `Genesis: ${this.title()}`+(n?`, ${n} ${unit(this.kind,n)}`:'')+(this.secs>=1?` in ${clock(this.secs)}`:'')}
    async send(){
      this.saveCount();
      this.note=await shareFiles([this.file],this.text());
      if(this.isConnected&&this.state==='review'){const v=this.q('video'),t=v?v.currentTime:0;this.draw();if(t)this.q('video').currentTime=t}
    }
    closeCam(){
      this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.tapped=false;
      if(this.ac){this.ac.close().catch(()=>{});this.ac=null}
      this.wake?.release().catch(()=>{});this.wake=null;
    }
    dropClip(){if(this.url)URL.revokeObjectURL(this.url);this.url='';this.file=null;this.clip=null;this.entry=null;this.saved=false}
  }
  customElements.define('record-me',RecordMe);
})();
