// Dad's side of the app. Shown instead of the training screens on the phone set up as Dad's.
(() => {
  const AL=()=>window.GVBAlerts,G=()=>window.GVB;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Everything from the other phone is treated as plain text.
  const plain=o=>typeof o==='string'?o.replace(/[<>"`]/g,''):Array.isArray(o)?o.map(plain):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[plain(k),plain(v)])):o;
  const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],QUICK=['Great job today!','Time to train!','Proud of you.','Drink some water.','Try to beat your best today.','Good luck at practice!'];
  const pad=n=>String(n).padStart(2,'0'),day=n=>{const t=new Date();t.setDate(t.getDate()+n);return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())};
  const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<2?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' hr ago':Math.round(m/1440)+(Math.round(m/1440)===1?' day ago':' days ago')};
  const at=h=>`${h%12||12}:00 ${h<12?'AM':'PM'}`,opt=(v,t,cur)=>`<option value="${esc(v)}"${String(v)===String(cur)?' selected':''}>${esc(t)}</option>`;
  let D=null; // the last answer from the server, kept while previewing

  const CH={pass:['Passes','Most passes each day','','Shows up after she records passing or types her count.'],serve:['Serves','Best serve round each day',' of 10','Shows up after her first serve challenge.'],vj:['Jump','Vertical jump',' in','Shows up after her first progress test.'],pu:['Push-ups','Push-ups in a row','','Shows up after her first progress test.']};
  // One line, one measure. Tap a point to read it.
  function chart(all,k,pick){
    const [,title,unit,none]=CH[k];if(!all.length)return `<p><b>${title}</b></p><p class="mut">${none}</p>`;
    const p=all.slice(-8),n=p.length,ys=p.map(d=>d.y),hi=Math.max(...ys),lo=Math.min(...ys),base=k==='vj'?Math.max(0,Math.floor(lo-Math.max(1,(hi-lo)*.5))):0,top=k==='serve'?10:hi===base?base+1:hi;
    const X=i=>n===1?160:24+i*272/(n-1),Y=v=>116-(v-base)/(top-base)*88,at=pick==null||pick>=n?n-1:pick,best=ys.indexOf(hi),d=+(all[all.length-1].y-all[0].y).toFixed(1);
    return `<p><b>${title}</b></p><svg class="dchart" viewBox="0 0 320 146" role="group" aria-label="${title}">
      <line class="ax" x1="8" x2="312" y1="116" y2="116"/>${n>1?`<polyline points="${p.map((q,i)=>X(i)+','+Y(q.y)).join(' ')}"/>`:''}
      ${p.map((q,i)=>`<g data-d1="pt" data-k="${i}" role="button" tabindex="0" aria-pressed="${i===at}" aria-label="${esc(q.full)}: ${q.y}${unit}"><rect x="${X(i)-Math.min(22,136/n)}" y="0" width="${Math.min(44,272/n)}" height="146"/><circle cx="${X(i)}" cy="${Y(q.y)}" r="${i===at?7:5}"/>${i===at||i===best||i===n-1?`<text class="v" x="${X(i)}" y="${Y(q.y)-12}">${q.y}</text>`:''}${n<6||i===0||i===n-1||(i===at&&i>1&&i<n-2)?`<text x="${X(i)}" y="136">${esc(q.x)}</text>`:''}</g>`).join('')}</svg>
      <p aria-live="polite">${esc(p[at].full)}: <b>${p[at].y}${unit}</b></p>
      <p class="mut">${all.length===1?'One result so far. The line starts with the next one.':d>0?`Up ${d}${k==='vj'?' in':''} since the first one.`:d<0?`Down ${-d}${k==='vj'?' in':''} since the first one.`:'Same as the first one.'}</p>
      ${n>1?`<details><summary>See every number</summary><ul class="list">${all.slice().reverse().map(q=>`<li><span>${esc(q.full)}</span><b>${q.y}${unit}</b></li>`).join('')}</ul></details>`:''}`}

  const clock=t=>{const [h,m]=String(t).split(':').map(Number);return isNaN(h)?'':`${h%12||12}:${pad(m)} ${h<12?'AM':'PM'}`},FEEL={easy:'Too easy',right:'Just right',hard:'Too hard'};
  function past(h,open){
    if(!h.length)return '<p class="mut">Her workouts show up here once she starts one.</p>';
    return h.map((w,i)=>{const id='w'+w.at+w.d+(w.open?'o':h.slice(i).filter(x=>x.at===w.at&&x.d===w.d&&!x.open).length),top=`<span class="dw"><b>${esc(G().nice(w.at))}: Day ${esc(w.d)}${w.quick?' Quick 20':''}</b>`;
      if(w.open)return `<div class="dopen">${top}<small>${w.n?`Started, got to ${+w.i} of ${+w.n}`:'Started, not finished'}</small></span></div>`;
      const did=w.ex.filter(e=>e.s>=e.of).length,easy=w.ex.filter(e=>e.f==='easy').length,hard=w.ex.filter(e=>e.f==='hard').length;
      const line=[w.full?`${did} of ${w.ex.length} exercises`:'',w.mins?w.mins+' min':'',easy?easy+' too easy':'',hard?hard+' too hard':''].filter(Boolean).join(', ')||esc(w.name);
      return `<details data-o="${esc(id)}"${open.has(id)?' open':''}><summary>${top}<small>${line}</small></span></summary>
        ${w.tm?`<p class="mut">Finished at ${clock(w.tm)}.</p>`:''}${w.full?'':'<p class="mut">This one was done before the app saved full details.</p>'}
        <ul class="list dex">${w.ex.map(e=>`<li><div><b>${esc(e.n)}</b>${e.t?`<small>Goal: ${esc(e.t)}</small>`:''}${e.r.length?`<small>Did: ${e.r.map(Number).join(', ')} ${esc(e.unit)}${e.prev&&e.best!==e.prev?` (best set ${e.best>e.prev?'up':'down'} from ${+e.prev})`:''}</small>`:''}${FEEL[e.f]?`<small class="df">${FEEL[e.f]}</small>`:''}</div><span class="${w.full&&e.s<e.of?'dmiss':''}">${w.full?(e.s?`${+e.s} of ${+e.of} set${e.of===1?'':'s'}`:'Not checked off'):`${+e.s} set${e.s===1?'':'s'}`}</span></li>`).join('')}</ul></details>`}).join('')}
  function plans(P,open){return P.map(d=>`<details data-o="p${d.d}"${open.has('p'+d.d)?' open':''}><summary><span class="dw"><b>Day ${d.d}: ${esc(d.name)}</b><small>About ${d.min} min, ${d.ex.length} exercises${d.done?', done this week':''}</small></span></summary>
    <ul class="list dex">${d.ex.map(e=>`<li><div><b>${esc(e.n)}</b><small>${esc(e.t)}${e.adj?` (${e.adj>0?'harder':'easier'} than the plan, from her feedback)`:''}</small><small>${esc(e.how)}</small></div></li>`).join('')}</ul></details>`).join('')}

  class DadBoard extends HTMLElement{
    connectedCallback(){
      this.f=this.f||{};this.note={};this.open=this.open||new Set();this.key=()=>this.load();
      if(!this.on){this.on=true;
        this.addEventListener('click',e=>{const b=e.target.closest('[data-d1]');if(b&&!b.disabled)this.act(b.dataset.d1,b.dataset.k)});
        this.addEventListener('toggle',e=>{const k=e.target.dataset?.o;if(k)this.open[e.target.open?'add':'delete'](k)},true);
        this.addEventListener('keydown',e=>{const b=e.target.closest('g[data-d1]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();this.act('pt',b.dataset.k)}});
        this.addEventListener('input',e=>{const k=e.target.dataset.f;if(k)this.f[k]=e.target.value});
        this.addEventListener('change',e=>{const k=e.target.dataset.f;if(k)this.f[k]=e.target.value})}
      this.see=()=>{if(!document.hidden)this.load()};
      document.addEventListener('visibilitychange',this.see);document.addEventListener('dadkey',this.key);
      this.draw();this.load()}
    disconnectedCallback(){document.removeEventListener('visibilitychange',this.see);document.removeEventListener('dadkey',this.key)}
    async load(){
      this.err='';
      if(!AL().ready()){this.err='Finishing setup…';this.quiet();await AL().refresh();if(!AL().ready()){this.err="Couldn't finish setup. Check the internet, then tap Refresh.";return this.quiet()}this.err=''}
      try{const r=await AL().call('/overview',{});
        if(r.ok)D={...r,snap:r.snap||!r.linked?plain(r.snap):D?.snap||null,msgs:[...r.msgs,...(D?.msgs||[]).filter(m=>!r.msgs.some(x=>x.id===m.id))].sort((x,y)=>y.at-x.at).slice(0,20),ctl:D&&D.ctl&&D.ctl.v>r.ctl.v?D.ctl:r.ctl};
        else this.err=r.status===404||r.status===403?'This phone was disconnected. Turn it off below, then set it up again.':"Couldn't load. Tap Refresh."}
      catch{this.err='No internet. Showing the last update.'}
      if(this.isConnected)this.quiet()}
    // A refresh shouldn't close the keyboard while he's typing.
    quiet(){const e=document.activeElement;if(!(e&&this.contains(e)&&/TEXTAREA|SELECT/.test(e.tagName)))this.draw()}
    say(k,t){this.note={[k]:t};if(this.isConnected)this.draw()}
    msg(k){return this.note[k]?`<p class="msg" role="status">${esc(this.note[k])}</p>`:''}
    get ctl(){return D?.ctl||{v:0,notes:[]}}
    // Her own changes count once her phone has picked up his.
    prac(){const c=this.ctl.prac;return this.f.prac||(c&&c.v>(D?.v||0)?c.days:D?.snap?.prac||c?.days||[])}
    draw(){
      const s=D?.snap,L=s?G().look(s):null,c=this.ctl,linked=D?.linked,f=this.f;
      const head=`<div class="rr-title"><h2>Dad</h2><button type="button" class="btn alt" data-d1="refresh">Refresh</button></div>
        ${this.err?`<p class="msg" role="status">${esc(this.err)}</p>`:''}<button type="button" class="btn sun rm-wide" data-d1="preview">Preview her app</button>`;
      if(!D){this.innerHTML=head+(this.err?this.phones():'<p class="mut">Loading…</p>');return}
      const r=c.remind||{gap:2,hour:16,paused:''},live=r.paused&&r.paused>=day(0)?r.paused:'',as=c.assign&&c.assign.day&&c.assign.date>=day(0)?c.assign:null,seen=s?.readMsgs||[],pr=this.prac(),g=c.goal||{},gv=(k,d)=>f['g'+k]??(c.goal?g[k]||0:d),hasGoal=!!(g.workouts||g.passes||g.serve),ck=f.ck||(L&&Object.keys(CH).find(k=>L.charts[k].length))||'pass';
      this.innerHTML=head+(linked?'':this.codeCard())+
      (L?`<section class="card"><h3>Her week</h3><p class="mut">Week ${L.week} of 6, level ${L.level}. Updated ${ago(D.at)}.</p>
        <div class="dstats"><div><b>${L.done.length}/3</b><span>workouts</span></div><div><b>${L.streak}</b><span>week streak</span></div><div><b>${L.total}</b><span>all time</span></div></div>
        ${L.strip}<p>${L.last?`Last workout: <b>${esc(G().nice(L.last))}</b>`:'No workouts yet.'}</p>
        ${L.parts.length?`<ul class="rules">${L.parts.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</section>
      <section class="card"><h3>Her workouts</h3><p class="mut">Tap one to see every exercise.</p>${past(L.history,this.open)}</section>
      <section class="card"><h3>What's in each workout</h3><p class="mut">Her plan for week ${L.week}.</p>${plans(L.plan,this.open)}</section>
      <section class="card"><h3>Progress</h3><div class="dtabs">${Object.keys(CH).map(k=>`<button type="button" class="btn alt" data-d1="ck" data-k="${k}" aria-pressed="${k===ck}">${CH[k][0]}</button>`).join('')}</div>${chart(L.charts[ck],ck,f.pt)}</section>`
        :linked?'<section class="card"><h3>Her week</h3><p class="mut">Her numbers show up after she opens the app.</p></section>':'')+
      (linked?`<section class="card"><h3>Send a message</h3>${D.notif?'<p class="mut">It pops up on her phone.</p>':"<p class=\"mut\">Her notifications are off, so she'll see it when she opens the app.</p>"}
        <div class="dquick">${QUICK.map((q,i)=>`<button type="button" class="btn alt" data-d1="quick" data-k="${i}">${esc(q)}</button>`).join('')}</div>
        <label class="lab" for="dmsg">Your message</label><textarea id="dmsg" data-f="msg" rows="3" maxlength="200">${esc(f.msg||'')}</textarea>
        <button type="button" class="btn sun rm-wide" data-d1="send">Send</button>${this.msg('send')}
        ${D.msgs.length?`<details><summary>Sent messages</summary><ul class="list">${D.msgs.slice(0,8).map(m=>`<li><span>${esc(m.text)}</span><small>${seen.includes(m.id)?'Seen':ago(m.at)}</small></li>`).join('')}</ul></details>`:''}</section>
      <section class="card"><h3>Weekly goal</h3>${!hasGoal?'<p class="mut">She sees it on her home screen. You get an alert when she hits it.</p>':(c.goal.v>(D.v||0)?'<p class="mut">Waiting for her to open the app.</p>':L?.goal.parts.length?`${L.goal.done?'<p><b>She hit it this week!</b></p>':''}${L.bars}`:'')}
        <label class="lab" for="gw">Workouts</label><select id="gw" class="al-sel" data-f="gworkouts">${[0,1,2,3,4,5].map(n=>opt(n,n||'No goal',gv('workouts',3))).join('')}</select>
        <label class="lab" for="gp">Most passes in one try</label><select id="gp" class="al-sel" data-f="gpasses">${[0,10,15,20,25,30,40,50,75,100].map(n=>opt(n,n||'No goal',gv('passes',25))).join('')}</select>
        <label class="lab" for="gs">Best serve round, out of 10</label><select id="gs" class="al-sel" data-f="gserve">${[0,3,4,5,6,7,8,9,10].map(n=>opt(n,n||'No goal',gv('serve',0))).join('')}</select>
        <p class="mut rm-small">It starts over every Monday until you change it.</p>
        <button type="button" class="btn sun rm-wide" data-d1="goal">${hasGoal?'Update goal':'Set goal'}</button>${hasGoal?'<button type="button" class="btn alt rm-wide" data-d1="ungoal">Clear goal</button>':''}${this.msg('goal')}</section>
      <section class="card"><h3>Pick a workout</h3>${as?`<p>${as.date===day(0)?'Today':esc(G().nice(as.date))}: <b>Day ${esc(as.day)}${as.quick?' Quick 20':''}</b></p>`:'<p class="mut">It shows at the top of her home screen that day.</p>'}
        <label class="lab" for="dday">Workout</label><select id="dday" class="al-sel" data-f="day">${opt('A','Day A: upper body and core',f.day)}${opt('B','Day B: legs and jumping',f.day)}${opt('C','Day C: serve skills',f.day)}</select>
        <label class="lab" for="dlen">Length</label><select id="dlen" class="al-sel" data-f="len">${opt('full','Full workout',f.len)}${opt('quick','Quick 20',f.len)}</select>
        <label class="lab" for="dwhen">When</label><select id="dwhen" class="al-sel" data-f="when">${[0,1,2,3,4,5,6].map(n=>opt(day(n),n===0?'Today':n===1?'Tomorrow':G().nice(day(n)),f.when)).join('')}</select>
        <button type="button" class="btn sun rm-wide" data-d1="assign">Assign it</button>${as?'<button type="button" class="btn alt rm-wide" data-d1="unassign">Clear it</button>':''}${this.msg('assign')}</section>
      <section class="card"><h3>Practice days</h3><div class="chips">${[1,2,3,4,5,6,0].map(i=>`<button type="button" data-d1="prac" data-k="${i}" aria-pressed="${pr.includes(i)}" class="${pr.includes(i)?'on':''}">${WD[i]}</button>`).join('')}</div>
        ${f.prac?'<button type="button" class="btn sun rm-wide" data-d1="pracsave">Save practice days</button>':''}${this.msg('prac')}</section>
      <section class="card"><h3>Coach's tip</h3><p class="mut">It shows up during the exercise you pick.</p>
        <label class="lab" for="dfor">Show it on</label><select id="dfor" class="al-sel" data-f="for">${opt('','Start of every workout',f.for)}${G().drills().map(n=>opt(n,n,f.for)).join('')}</select>
        <label class="lab" for="dtip">Tip</label><textarea id="dtip" data-f="tip" rows="3" maxlength="300">${esc(f.tip||'')}</textarea>
        <button type="button" class="btn sun rm-wide" data-d1="tip">Send tip</button>${this.msg('tip')}
        ${c.notes?.length?`<details><summary>Sent tips</summary><ul class="list">${c.notes.slice(0,8).map(n=>{const x=(L?.notes||[]).find(y=>y.id===n.id);return `<li><span>${esc(n.text)}${n.for?` (${esc(n.for)})`:''}</span><small>${x?.done?'Read':x?'On her phone':'Waiting'}</small></li>`}).join('')}</ul></details>`:''}</section>
      <section class="card"><h3>Reminders</h3><p class="mut">${live?`Paused through ${esc(G().nice(live))}.`:D.remindOn?`On. She gets a nudge after ${r.gap} day${r.gap===1?'':'s'} without a workout.`:D.notif?'Off. Save to turn them on the next time she opens the app.':'Off. She has to allow notifications on her phone first.'}</p>
        <label class="lab" for="dgap">Remind her after</label><select id="dgap" class="al-sel" data-f="gap">${opt(1,'1 day without a workout',f.gap??r.gap)}${opt(2,'2 days without a workout',f.gap??r.gap)}</select>
        <label class="lab" for="dhour">What time</label><select id="dhour" class="al-sel" data-f="hour">${[9,10,11,12,13,14,15,16,17,18,19].map(h=>opt(h,at(h),f.hour??r.hour)).join('')}</select>
        <label class="lab" for="dpause">Pause</label><select id="dpause" class="al-sel" data-f="pause">${opt('','Not paused',f.pause??live)}${live&&![day(0),day(2),day(6)].includes(live)?opt(live,'Through '+G().nice(live),f.pause??live):''}${opt(day(0),'Just today',f.pause??live)}${opt(day(2),'3 days',f.pause??live)}${opt(day(6),'1 week',f.pause??live)}</select>
        <button type="button" class="btn sun rm-wide" data-d1="remind">Save reminders</button>${this.msg('remind')}</section>`:'')+this.phones()}
    codeCard(){return `<section class="card testdue"><h3>Connect her phone</h3><p>On her phone: open Progress, then Workout alerts, tap This is Genesis's phone, and enter this code.</p><p class="al-code">${esc(AL().code())}</p>
      <button type="button" class="btn sun rm-wide" data-d1="share">Text her the code</button>${this.msg('share')}</section>`}
    phones(){return `<section class="card"><h3>Phones and alerts</h3><p class="mut">${D?.linked?'Her phone is connected.':'Her phone is not connected yet.'} You get an alert when she finishes a workout.</p>
      <button type="button" class="btn alt rm-wide" data-d1="test">Send myself a test alert</button>${D?.linked?`<button type="button" class="btn alt rm-wide" data-d1="reset">${this.sure==='reset'?'Tap again to disconnect her phone':'Connect a different phone'}</button>`:''}
      <button type="button" class="btn alt rm-wide" data-d1="off">${this.sure==='off'?'Tap again to turn off and delete':"Turn off Dad's phone"}</button>${this.msg('phones')}
      <p class="mut rm-small">Turning this off also deletes her numbers and your messages from the server. Her progress stays on her phone.</p></section>`}
    async change(k,patch,done){
      this.say(k,'Saving…');
      try{const r=await AL().call('/manage',{ctl:this.ctl,today:day(0),patch});
        if(!r.ok){this.say(k,"Couldn't save. Try again.");return false}
        D.ctl=r.ctl;this.say(k,r.sent?done+' Her phone got a notification.':done+' She gets it when she opens the app.');return true}
      catch{this.say(k,'No internet. Try again.');return false}}
    async act(w,k){
      const f=this.f;if(this.busy)return;if(w!=='off'&&w!=='reset')this.sure='';
      this.busy=true;try{
      if(w==='refresh'){this.note={};await this.load()}
      else if(w==='preview')G().preview(D?.snap);
      else if(w==='quick'){f.msg=QUICK[k];this.draw();this.querySelector('[data-d1="send"]').focus()}
      else if(w==='send'){
        const text=(f.msg||'').trim();if(!text)return this.say('send','Type a message first.');
        // The same id is reused on a retry, so a message never goes out twice.
        if(f.sent!==text){f.sent=text;f.id=Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
        this.say('send','Sending…');
        try{const r=await AL().call('/send',{text,id:f.id,have:D.msgs});
          if(!r.ok)return this.say('send',r.status===429?"That's the most for one day. Try again tomorrow.":"It didn't send. Try again.");
          D.msgs=r.msgs;f.msg='';f.sent='';this.say('send',r.sent||r.repeat?'Sent to her phone.':"Saved. She'll see it when she opens the app.")}
        catch{this.say('send','No internet. Try again.')}}
      else if(w==='ck'){f.ck=k;f.pt=null;this.draw();this.querySelector(`[data-d1="ck"][data-k="${k}"]`).focus()}
      else if(w==='pt'){f.pt=+k;this.draw();this.querySelector(`[data-d1="pt"][data-k="${k}"]`).focus()}
      else if(w==='goal'||w==='ungoal'){const v=i=>w==='goal'?+this.querySelector(i).value:0,goal={workouts:v('#gw'),passes:v('#gp'),serve:v('#gs')};
        if(w==='goal'&&!goal.workouts&&!goal.passes&&!goal.serve)return this.say('goal','Pick at least one goal first.');
        if(await this.change('goal',{goal},w==='goal'?'Goal set.':'Goal cleared.')){['workouts','passes','serve'].forEach(x=>delete f['g'+x]);this.draw()}}
      else if(w==='assign')await this.change('assign',{assign:{day:f.day||'A',quick:f.len==='quick',date:f.when||day(0)}},'Assigned.');
      else if(w==='unassign')await this.change('assign',{assign:{day:'',quick:false,date:''}},'Cleared.');
      else if(w==='prac'){const p=this.prac(),n=+k;f.prac=p.includes(n)?p.filter(x=>x!==n):[...p,n];this.note={};this.draw();this.querySelector(`[data-d1="prac"][data-k="${n}"]`).focus()}
      else if(w==='pracsave'){const p=f.prac;f.prac=null;if(!await this.change('prac',{prac:p},'Saved.')){f.prac=p;this.draw()}}
      else if(w==='tip'){const text=(f.tip||'').trim();if(!text)return this.say('tip','Type a tip first.');if(await this.change('tip',{note:{id:Date.now(),text,for:f.for||''}},'Tip sent.')){f.tip='';this.draw()}}
      else if(w==='remind'){const v=i=>this.querySelector(i).value;if(await this.change('remind',{remind:{gap:+v('#dgap'),hour:+v('#dhour'),paused:v('#dpause')}},'Saved.')){delete f.gap;delete f.hour;delete f.pause;this.draw()}}
      else if(w==='share'){const t=AL().shareText();if(navigator.share)navigator.share({text:t}).catch(()=>{});else navigator.clipboard.writeText(t).then(()=>this.say('share','Copied. Paste it in a text to Genesis.'),()=>this.say('share','Write the code down for her.'))}
      else if(w==='test'){this.say('phones','Sending…');try{const r=await AL().call('/done',{test:true,id:'t'+Date.now()});this.say('phones',r.sent?'Sent. It should show up in a few seconds.':"It didn't go through. Check that notifications are on for this app.")}catch{this.say('phones','No internet. Try again.')}}
      else if(w==='reset'||w==='off'){
        if(this.sure!==w){this.sure=w;this.note={};return this.draw()}this.sure='';
        try{if(w==='off'){await AL().dadOff();D=null;G().redraw(true);scrollTo(0,0);return}
          const r=await AL().call('/reset',{});if(!r.ok)throw 0;D={...D,linked:false,snap:null,notif:false,remindOn:false};this.say('phones','Disconnected. Wait a minute, then use the code above on the new phone.');scrollTo(0,0)}
        catch{this.say('phones','No internet. Try again.')}}
      }finally{this.busy=false}}
  }
  if(AL()?.on)customElements.define('dad-board',DadBoard);
})();
